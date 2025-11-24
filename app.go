package main

import (
	"context"
	"crypto/md5"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/fsnotify/fsnotify"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// Config holds user preferences
type Config struct {
	HomeFolder        string                `json:"homeFolder"`
	ExportFolder      string                `json:"exportFolder,omitempty"`
	ExportJobs        map[string]*ExportJob `json:"exportJobs,omitempty"`
	ExportPreferences *ExportPreferences    `json:"exportPreferences,omitempty"`
}

// ExportPreferences holds user's export settings
type ExportPreferences struct {
	Preset     string `json:"preset"`     // "10mb", "25mb", or "custom"
	TargetSize int    `json:"targetSize"` // In MB
}

// ExportJob represents an export task
type ExportJob struct {
	ID         string    `json:"id"`
	FileName   string    `json:"fileName"`
	Status     string    `json:"status"` // "pending", "processing", "completed", "failed"
	Progress   float64   `json:"progress"`
	ErrorMsg   string    `json:"errorMsg,omitempty"`
	OutputPath string    `json:"outputPath"`
	StartTime  float64   `json:"startTime"`
	EndTime    float64   `json:"endTime"`
	TargetSize int       `json:"targetSize"`
	ActualSize int64     `json:"actualSize,omitempty"` // Actual file size in bytes
	CreatedAt  time.Time `json:"createdAt"`
}

// App struct
type App struct {
	ctx             context.Context
	currentFilePath string
	server          *http.Server
	config          *Config
	configPath      string
	exportJobs      map[string]*ExportJob
	exportMutex     sync.RWMutex
	videoCache      []VideoFile
	cacheMutex      sync.RWMutex
	watcher         *fsnotify.Watcher
	watcherMutex    sync.Mutex
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{
		exportJobs: make(map[string]*ExportJob),
	}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	a.loadConfig()
	a.startVideoServer()
	a.initFileWatcher()

	// Start watching home folder if it's already set
	if a.config.HomeFolder != "" {
		a.startWatchingFolder(a.config.HomeFolder)
	}
}

// shutdown is called when the app closes
func (a *App) shutdown(ctx context.Context) {
	a.stopWatchingFolder()
}

// loadConfig loads the config from the user's config directory
func (a *App) loadConfig() {
	// Get user config directory
	configDir, err := os.UserConfigDir()
	if err != nil {
		fmt.Printf("Failed to get config dir: %v\n", err)
		a.config = &Config{}
		return
	}

	// Create app config directory if it doesn't exist
	appConfigDir := filepath.Join(configDir, "VideoEditor")
	os.MkdirAll(appConfigDir, 0755)

	a.configPath = filepath.Join(appConfigDir, "config.json")

	// Load config file
	data, err := os.ReadFile(a.configPath)
	if err != nil {
		// Config doesn't exist yet, create new one
		a.config = &Config{}
		return
	}

	// Parse config
	var config Config
	if err := json.Unmarshal(data, &config); err != nil {
		fmt.Printf("Failed to parse config: %v\n", err)
		a.config = &Config{}
		return
	}

	a.config = &config

	// Load export jobs from config
	if a.config.ExportJobs != nil {
		a.exportJobs = a.config.ExportJobs
	}
}

// saveConfig saves the config to disk
func (a *App) saveConfig() error {
	// Sync export jobs to config before saving
	a.exportMutex.RLock()
	a.config.ExportJobs = a.exportJobs
	a.exportMutex.RUnlock()

	data, err := json.MarshalIndent(a.config, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(a.configPath, data, 0644)
}

// startVideoServer starts a local HTTP server to serve video files
func (a *App) startVideoServer() {
	mux := http.NewServeMux()

	mux.HandleFunc("/video", func(w http.ResponseWriter, r *http.Request) {
		if a.currentFilePath == "" {
			http.Error(w, "No video file loaded", http.StatusNotFound)
			return
		}

		// Get the file extension to determine MIME type
		ext := strings.ToLower(filepath.Ext(a.currentFilePath))
		mimeType := getMimeType(ext)

		// Open the file
		file, err := os.Open(a.currentFilePath)
		if err != nil {
			http.Error(w, "Failed to open video file", http.StatusInternalServerError)
			return
		}
		defer file.Close()

		// Get file info for size
		fileInfo, err := file.Stat()
		if err != nil {
			http.Error(w, "Failed to get file info", http.StatusInternalServerError)
			return
		}

		// Set headers
		w.Header().Set("Content-Type", mimeType)
		w.Header().Set("Accept-Ranges", "bytes")
		w.Header().Set("Access-Control-Allow-Origin", "*")

		// Serve the file with range support for seeking
		http.ServeContent(w, r, filepath.Base(a.currentFilePath), fileInfo.ModTime(), file)
	})

	mux.HandleFunc("/thumbnail/", func(w http.ResponseWriter, r *http.Request) {
		// Extract video path from URL
		videoPath := r.URL.Query().Get("path")
		if videoPath == "" {
			http.Error(w, "No path provided", http.StatusBadRequest)
			return
		}

		// Check if file exists
		if _, err := os.Stat(videoPath); os.IsNotExist(err) {
			http.Error(w, "Video file not found", http.StatusNotFound)
			return
		}

		// Generate thumbnail using FFmpeg
		thumbnailData, err := a.generateThumbnail(videoPath)
		if err != nil {
			fmt.Printf("Failed to generate thumbnail for %s: %v\n", videoPath, err)
			http.Error(w, "Failed to generate thumbnail", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "image/jpeg")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.Write(thumbnailData)
	})

	a.server = &http.Server{
		Addr:    "127.0.0.1:9876",
		Handler: mux,
	}

	go func() {
		if err := a.server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			fmt.Printf("Video server error: %v\n", err)
		}
	}()
}

// generateThumbnail creates a thumbnail for a video file using FFmpeg
func (a *App) generateThumbnail(videoPath string) ([]byte, error) {
	// Create thumbnail cache directory
	cacheDir, err := os.UserCacheDir()
	if err != nil {
		return nil, fmt.Errorf("failed to get cache dir: %w", err)
	}
	thumbnailDir := filepath.Join(cacheDir, "VideoEditor", "thumbnails")
	os.MkdirAll(thumbnailDir, 0755)

	// Generate cache filename based on video path hash
	hash := md5.Sum([]byte(videoPath))
	thumbnailPath := filepath.Join(thumbnailDir, hex.EncodeToString(hash[:])+".jpg")

	// Check if thumbnail already exists
	if data, err := os.ReadFile(thumbnailPath); err == nil {
		fmt.Printf("✓ Serving cached thumbnail for: %s\n", filepath.Base(videoPath))
		return data, nil
	}

	// Generate thumbnail using FFmpeg
	fmt.Printf("⟳ Generating thumbnail for: %s\n", filepath.Base(videoPath))
	// Extract frame at 1 second, scale to 320x180
	cmd := exec.Command("ffmpeg",
		"-i", videoPath,
		"-ss", "00:00:01.000",
		"-vframes", "1",
		"-vf", "scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2",
		"-f", "image2",
		"-y",
		thumbnailPath,
	)

	if err := cmd.Run(); err != nil {
		return nil, fmt.Errorf("ffmpeg failed: %w", err)
	}

	// Read the generated thumbnail
	data, err := os.ReadFile(thumbnailPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read thumbnail: %w", err)
	}

	return data, nil
}

// Greet returns a greeting for the given name
func (a *App) Greet(name string) string {
	return fmt.Sprintf("Hello %s, It's show time!", name)
}

// VideoFileData contains the video file information
type VideoFileData struct {
	URL      string `json:"url"`
	FileName string `json:"fileName"`
}

// OpenVideoFile opens a file dialog and returns the video URL
func (a *App) OpenVideoFile() (*VideoFileData, error) {
	filePath, err := runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "Select a video file",
		Filters: []runtime.FileFilter{
			{
				DisplayName: "Video Files",
				Pattern:     "*.mp4;*.avi;*.mov;*.mkv;*.webm;*.flv;*.wmv;*.m4v",
			},
			{
				DisplayName: "All Files",
				Pattern:     "*.*",
			},
		},
	})

	if err != nil {
		return nil, err
	}

	if filePath == "" {
		return nil, nil
	}

	// Store the current file path
	a.currentFilePath = filePath

	return &VideoFileData{
		URL:      "http://127.0.0.1:9876/video",
		FileName: filepath.Base(filePath),
	}, nil
}

// StartExport starts a new export job
func (a *App) StartExport(sourcePath, outputPath, fileName string, startTime, endTime float64, targetSizeMB int) (string, error) {
	jobID := fmt.Sprintf("%d", time.Now().UnixNano())

	job := &ExportJob{
		ID:         jobID,
		FileName:   fileName,
		Status:     "pending",
		Progress:   0,
		OutputPath: filepath.Join(outputPath, fileName+".mp4"),
		StartTime:  startTime,
		EndTime:    endTime,
		TargetSize: targetSizeMB,
		CreatedAt:  time.Now(),
	}

	a.exportMutex.Lock()
	a.exportJobs[jobID] = job
	a.exportMutex.Unlock()

	// Save config to persist export job
	a.saveConfig()

	// Emit event so frontend knows about the new job immediately
	runtime.EventsEmit(a.ctx, "export:progress", jobID, "pending", 0.0)

	// Start export in background
	go a.processExport(jobID, sourcePath)

	return jobID, nil
}

// processExport handles the FFmpeg export process
func (a *App) processExport(jobID, sourcePath string) {
	a.exportMutex.Lock()
	job := a.exportJobs[jobID]
	a.exportMutex.Unlock()

	if job == nil {
		return
	}

	// Update status to processing
	a.updateJobStatus(jobID, "processing", 0, "")

	// Calculate duration and bitrate
	duration := job.EndTime - job.StartTime
	targetBitrate := a.calculateBitrate(job.TargetSize, duration)

	// Build FFmpeg command
	args := []string{
		"-i", sourcePath,
		"-ss", fmt.Sprintf("%.3f", job.StartTime),
		"-t", fmt.Sprintf("%.3f", duration),
		"-c:v", "libx264",
		"-b:v", fmt.Sprintf("%dk", targetBitrate),
		"-c:a", "aac",
		"-b:a", "128k",
		"-movflags", "+faststart",
		"-y",
		job.OutputPath,
	}

	cmd := exec.Command("ffmpeg", args...)

	err := cmd.Run()

	if err != nil {
		a.updateJobStatus(jobID, "failed", 0, err.Error())
		return
	}

	// Get the actual file size
	var actualSize int64
	fileInfo, err := os.Stat(job.OutputPath)
	if err == nil {
		actualSize = fileInfo.Size()
		a.exportMutex.Lock()
		if job, exists := a.exportJobs[jobID]; exists {
			job.ActualSize = actualSize
		}
		a.exportMutex.Unlock()
	}

	// Mark as completed
	a.updateJobStatus(jobID, "completed", 100, "")

	// Emit completion event with actual file size to frontend
	runtime.EventsEmit(a.ctx, "export:complete", jobID, actualSize)
}

// calculateBitrate calculates video bitrate to hit target file size
func (a *App) calculateBitrate(targetSizeMB int, durationSeconds float64) int {
	// Reduce target by 10% to account for container overhead, bitrate variance, and metadata
	// This ensures the final file stays under the user's target size
	targetBits := float64(targetSizeMB) * 8 * 1024 * 1024 * 0.90

	// Reserve space for audio (128kbps)
	audioBits := 128 * 1024 * durationSeconds

	// Calculate video bitrate
	videoBits := targetBits - audioBits
	videoBitrate := videoBits / durationSeconds / 1024 // Convert to kbps

	return int(math.Max(100, videoBitrate)) // Minimum 100kbps
}

// updateJobStatus updates job status and emits event
func (a *App) updateJobStatus(jobID, status string, progress float64, errorMsg string) {
	a.exportMutex.Lock()
	if job, exists := a.exportJobs[jobID]; exists {
		job.Status = status
		job.Progress = progress
		job.ErrorMsg = errorMsg
	}
	a.exportMutex.Unlock()

	// Save config to persist job status changes
	a.saveConfig()

	runtime.EventsEmit(a.ctx, "export:progress", jobID, status, progress)
}

// GetExportJobs returns all export jobs
func (a *App) GetExportJobs() []*ExportJob {
	a.exportMutex.RLock()
	defer a.exportMutex.RUnlock()

	jobs := make([]*ExportJob, 0, len(a.exportJobs))
	for _, job := range a.exportJobs {
		jobs = append(jobs, job)
	}
	return jobs
}

// CancelExport cancels an export job
func (a *App) CancelExport(jobID string) error {
	a.exportMutex.Lock()
	defer a.exportMutex.Unlock()

	if job, exists := a.exportJobs[jobID]; exists {
		job.Status = "cancelled"
		return nil
	}
	return fmt.Errorf("job not found")
}

// getMimeType returns the MIME type based on file extension
func getMimeType(ext string) string {
	mimeTypes := map[string]string{
		".mp4":  "video/mp4",
		".avi":  "video/x-msvideo",
		".mov":  "video/quicktime",
		".mkv":  "video/x-matroska",
		".webm": "video/webm",
		".flv":  "video/x-flv",
		".wmv":  "video/x-ms-wmv",
		".m4v":  "video/mp4",
	}

	if mime, ok := mimeTypes[ext]; ok {
		return mime
	}
	return "video/mp4" // default
}

// SelectHomeFolder opens a directory picker and saves it as the home folder
func (a *App) SelectHomeFolder() (string, error) {
	folderPath, err := runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "Select Home Folder for Videos",
	})

	if err != nil {
		return "", err
	}

	if folderPath == "" {
		return "", nil
	}

	// Stop watching old folder
	if a.config.HomeFolder != "" {
		a.stopWatchingCurrentFolder()
	}

	// Save to config
	a.config.HomeFolder = folderPath
	if err := a.saveConfig(); err != nil {
		return "", fmt.Errorf("failed to save config: %w", err)
	}

	// Clear video cache when folder changes
	a.cacheMutex.Lock()
	a.videoCache = nil
	a.cacheMutex.Unlock()

	// Start watching new folder
	a.startWatchingFolder(folderPath)

	return folderPath, nil
}

// SelectExportFolder opens a directory picker for export destination and saves it to config
func (a *App) SelectExportFolder() (string, error) {
	folderPath, err := runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "Select Export Destination",
	})

	if err != nil {
		return "", err
	}

	if folderPath != "" {
		// Save to config
		a.config.ExportFolder = folderPath
		a.saveConfig()
	}

	return folderPath, nil
}

// GetExportFolder returns the last used export folder
func (a *App) GetExportFolder() string {
	return a.config.ExportFolder
}

// GetHomeFolder returns the currently set home folder
func (a *App) GetHomeFolder() string {
	return a.config.HomeFolder
}

// GetExportPreferences returns the user's saved export preferences
func (a *App) GetExportPreferences() *ExportPreferences {
	if a.config.ExportPreferences == nil {
		// Return default preferences
		return &ExportPreferences{
			Preset:     "10mb",
			TargetSize: 10,
		}
	}
	return a.config.ExportPreferences
}

// SaveExportPreferences saves the user's export preferences
func (a *App) SaveExportPreferences(preset string, targetSize int) error {
	a.config.ExportPreferences = &ExportPreferences{
		Preset:     preset,
		TargetSize: targetSize,
	}
	return a.saveConfig()
}

// OpenExportedVideo opens the exported video file with the default application
func (a *App) OpenExportedVideo(filePath string) error {
	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("cmd", "/c", "start", "", filePath)
	case "darwin":
		cmd = exec.Command("open", filePath)
	default: // linux
		cmd = exec.Command("xdg-open", filePath)
	}

	return cmd.Start()
}

// ShowExportInFolder opens the file manager and highlights the file
func (a *App) ShowExportInFolder(filePath string) error {
	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("explorer", "/select,", filePath)
	case "darwin":
		cmd = exec.Command("open", "-R", filePath)
	default: // linux
		// Most Linux file managers don't support selecting a file, so just open the directory
		dir := filepath.Dir(filePath)
		cmd = exec.Command("xdg-open", dir)
	}

	return cmd.Start()
}

// OpenHomeFolder opens the home folder in the system file manager
func (a *App) OpenHomeFolder() error {
	if a.config.HomeFolder == "" {
		return fmt.Errorf("no home folder set")
	}

	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("explorer", a.config.HomeFolder)
	case "darwin":
		cmd = exec.Command("open", a.config.HomeFolder)
	default: // linux
		cmd = exec.Command("xdg-open", a.config.HomeFolder)
	}

	return cmd.Start()
}

// VideoFile represents a video file in the home folder
type VideoFile struct {
	Name         string    `json:"name"`
	Path         string    `json:"path"`
	Size         int64     `json:"size"`
	ModifiedTime time.Time `json:"modifiedTime"`
}

// GetVideosFromHomeFolder returns all video files in the home folder (uses cache)
func (a *App) GetVideosFromHomeFolder() ([]VideoFile, error) {
	// Check if we have cached videos
	a.cacheMutex.RLock()
	if len(a.videoCache) > 0 {
		cachedVideos := a.videoCache
		a.cacheMutex.RUnlock()
		fmt.Printf("✓ Returning %d videos from cache\n", len(cachedVideos))
		return cachedVideos, nil
	}
	a.cacheMutex.RUnlock()

	// No cache, load videos
	fmt.Println("⟳ Loading videos from disk (cache empty)...")
	return a.loadVideosFromDisk()
}

// loadVideosFromDisk loads videos from disk and updates the cache
func (a *App) loadVideosFromDisk() ([]VideoFile, error) {
	if a.config.HomeFolder == "" {
		return []VideoFile{}, nil
	}

	// Check if folder exists
	if _, err := os.Stat(a.config.HomeFolder); os.IsNotExist(err) {
		return nil, fmt.Errorf("home folder does not exist")
	}

	var videos []VideoFile
	videoExtensions := map[string]bool{
		".mp4": true, ".avi": true, ".mov": true, ".mkv": true,
		".webm": true, ".flv": true, ".wmv": true, ".m4v": true,
	}

	// Read directory
	entries, err := os.ReadDir(a.config.HomeFolder)
	if err != nil {
		return nil, fmt.Errorf("failed to read directory: %w", err)
	}

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		ext := strings.ToLower(filepath.Ext(entry.Name()))
		if !videoExtensions[ext] {
			continue
		}

		fullPath := filepath.Join(a.config.HomeFolder, entry.Name())
		info, err := entry.Info()
		if err != nil {
			continue
		}

		videos = append(videos, VideoFile{
			Name:         entry.Name(),
			Path:         fullPath,
			Size:         info.Size(),
			ModifiedTime: info.ModTime(),
		})
	}

	// Sort videos by modification time (newest first)
	sort.Slice(videos, func(i, j int) bool {
		return videos[i].ModifiedTime.After(videos[j].ModifiedTime)
	})

	// Update cache
	a.cacheMutex.Lock()
	a.videoCache = videos
	a.cacheMutex.Unlock()

	fmt.Printf("✓ Loaded %d videos from disk and cached them\n", len(videos))
	return videos, nil
}

// LoadVideoFromPath loads a video file from a given path
func (a *App) LoadVideoFromPath(filePath string) (*VideoFileData, error) {
	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		return nil, fmt.Errorf("file does not exist")
	}

	// Store the current file path
	a.currentFilePath = filePath

	return &VideoFileData{
		URL:      "http://127.0.0.1:9876/video",
		FileName: filepath.Base(filePath),
	}, nil
}

// initFileWatcher initializes the file system watcher
func (a *App) initFileWatcher() {
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		fmt.Printf("Failed to create file watcher: %v\n", err)
		return
	}
	a.watcher = watcher

	// Start watching for events in a goroutine
	go a.watchFileEvents()
}

// watchFileEvents handles file system events
func (a *App) watchFileEvents() {
	if a.watcher == nil {
		return
	}

	videoExtensions := map[string]bool{
		".mp4": true, ".avi": true, ".mov": true, ".mkv": true,
		".webm": true, ".flv": true, ".wmv": true, ".m4v": true,
	}

	for {
		select {
		case event, ok := <-a.watcher.Events:
			if !ok {
				return
			}

			// Check if this is a video file
			ext := strings.ToLower(filepath.Ext(event.Name))
			if !videoExtensions[ext] {
				continue
			}

			// Handle Create, Remove, and Rename events
			if event.Op&fsnotify.Create == fsnotify.Create ||
				event.Op&fsnotify.Remove == fsnotify.Remove ||
				event.Op&fsnotify.Rename == fsnotify.Rename {

				fmt.Printf("Video folder changed: %s %s\n", event.Op, event.Name)

				// Invalidate cache
				a.cacheMutex.Lock()
				a.videoCache = nil
				a.cacheMutex.Unlock()

				// Reload videos from disk
				videos, err := a.loadVideosFromDisk()
				if err != nil {
					fmt.Printf("Failed to reload videos: %v\n", err)
					continue
				}

				// Emit event to frontend with updated video list
				runtime.EventsEmit(a.ctx, "videos:updated", videos)
			}

		case err, ok := <-a.watcher.Errors:
			if !ok {
				return
			}
			fmt.Printf("File watcher error: %v\n", err)
		}
	}
}

// startWatchingFolder starts watching the specified folder for changes
func (a *App) startWatchingFolder(folderPath string) {
	a.watcherMutex.Lock()
	defer a.watcherMutex.Unlock()

	if a.watcher == nil {
		return
	}

	// Check if folder exists
	if _, err := os.Stat(folderPath); os.IsNotExist(err) {
		fmt.Printf("Folder does not exist: %s\n", folderPath)
		return
	}

	// Add folder to watcher
	err := a.watcher.Add(folderPath)
	if err != nil {
		fmt.Printf("Failed to watch folder %s: %v\n", folderPath, err)
		return
	}

	fmt.Printf("✓ Now watching folder for changes: %s\n", folderPath)
}

// stopWatchingCurrentFolder stops watching the current home folder
func (a *App) stopWatchingCurrentFolder() {
	a.watcherMutex.Lock()
	defer a.watcherMutex.Unlock()

	if a.watcher == nil || a.config.HomeFolder == "" {
		return
	}

	// Remove the current folder from watcher
	err := a.watcher.Remove(a.config.HomeFolder)
	if err != nil {
		fmt.Printf("Failed to stop watching folder: %v\n", err)
		return
	}

	fmt.Printf("✓ Stopped watching folder: %s\n", a.config.HomeFolder)
}

// stopWatchingFolder stops watching and closes the watcher (called on shutdown)
func (a *App) stopWatchingFolder() {
	a.watcherMutex.Lock()
	defer a.watcherMutex.Unlock()

	if a.watcher == nil {
		return
	}

	// Close the watcher
	err := a.watcher.Close()
	if err != nil {
		fmt.Printf("Failed to close watcher: %v\n", err)
	}
}
