package backend

import (
	"VideoEditor/backend/config"
	"VideoEditor/backend/export"
	"VideoEditor/backend/filesystem"
	"VideoEditor/backend/server"
	"VideoEditor/backend/thumbnail"
	"VideoEditor/backend/video"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx             context.Context
	currentFilePath string
	videoServer     *server.VideoServer
	config          *config.Config
	configPath      string
	exportManager   *export.Manager
	videoCache      *video.Cache
	videoWatcher    *video.Watcher
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) Startup(ctx context.Context) {
	a.ctx = ctx
	a.loadConfig()
	a.checkFFmpeg()
	a.initExportManager()
	a.initVideoCache()
	a.startVideoServer()
	if err := a.initFileWatcher(); err != nil {
		fmt.Printf("%v\n", err)
	}

	// Start watching home folder if it's already set
	if a.config.HomeFolder != "" && a.videoWatcher != nil {
		a.videoWatcher.StartWatching(a.config.HomeFolder)
	}
}

// checkFFmpeg verifies that FFmpeg is installed and accessible
func (a *App) checkFFmpeg() {
	_, err := exec.LookPath("ffmpeg")
	if err != nil {
		runtime.MessageDialog(a.ctx, runtime.MessageDialogOptions{
			Type:    runtime.WarningDialog,
			Title:   "FFmpeg Not Found",
			Message: "FFmpeg is required for video exports and thumbnails but was not found in your system PATH.\n\nPlease install FFmpeg and restart the application.\n\nOn Ubuntu/Debian: sudo apt install ffmpeg\nOn Fedora: sudo dnf install ffmpeg\nOn macOS: brew install ffmpeg\nOn Windows: Download from https://ffmpeg.org/download.html",
		})
	}
}

// Shutdown is called when the app closes
func (a *App) Shutdown(ctx context.Context) {
	if a.videoWatcher != nil {
		a.videoWatcher.Close()
	}
	if a.videoServer != nil {
		if err := a.videoServer.Stop(ctx); err != nil {
			fmt.Printf("Failed to stop video server: %v\n", err)
		}
	}
}

// loadConfig loads the config from the user's config directory
func (a *App) loadConfig() {
	cfg, configPath, err := config.Load()
	a.configPath = configPath

	if err != nil {
		fmt.Printf("Failed to load config: %v\n", err)
		a.config = &config.Config{}
		return
	}

	a.config = cfg
}

// saveConfig saves the config to disk
func (a *App) saveConfig() error {
	if a.configPath == "" {
		return fmt.Errorf("config path not initialized")
	}
	// Sync export jobs to config before saving
	if a.exportManager != nil {
		a.config.ExportJobs = a.exportManager.GetJobsMap()
	}

	return config.Save(a.configPath, a.config)
}

// initExportManager initializes the export manager
func (a *App) initExportManager() {
	a.exportManager = export.NewManager(
		func(jobID, status string) {
			runtime.EventsEmit(a.ctx, "export:progress", jobID, status)
		},
		func(jobID string, actualSize int64) {
			runtime.EventsEmit(a.ctx, "export:complete", jobID, actualSize)
		},
		a.saveConfig,
	)

	// Load export jobs from config
	a.exportManager.LoadJobs(a.config.ExportJobs)
}

// initVideoCache initializes the video cache
func (a *App) initVideoCache() {
	a.videoCache = video.NewCache()
}

// startVideoServer starts the HTTP server for video streaming
func (a *App) startVideoServer() {
	a.videoServer = server.New(
		func() string {
			return a.currentFilePath
		},
		func(videoPath string) ([]byte, error) {
			return thumbnail.Generate(videoPath)
		},
	)
	if err := a.videoServer.Start(); err != nil {
		fmt.Printf("Failed to start video server: %v\n", err)
	}
}

// initFileWatcher initializes the file system watcher
func (a *App) initFileWatcher() error {
	watcher, err := video.NewWatcher(
		a.videoCache,
		func(videos []video.File) {
			// Emit event to frontend with updated video list
			runtime.EventsEmit(a.ctx, "videos:updated", videos)
		},
		func(videoPath string) {
			// Delete thumbnail when video is removed
			if err := thumbnail.Delete(videoPath); err != nil {
				fmt.Printf("Failed to delete thumbnail: %v\n", err)
			}
		},
	)
	if err != nil {
		return fmt.Errorf("failed to create file watcher: %w", err)
	}

	a.videoWatcher = watcher
	return nil
}

// LoadVideoFromPath loads a video file from a given path
func (a *App) LoadVideoFromPath(filePath string) (*video.FileData, error) {
	// Store the current file path
	a.currentFilePath = filePath

	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		return nil, fmt.Errorf("file does not exist")
	}

	return &video.FileData{
		URL:      a.videoServer.BaseURL() + "/video",
		FileName: filepath.Base(filePath),
	}, nil
}

// GetVideoServerURL returns the base URL of the local video server
func (a *App) GetVideoServerURL() string {
	return a.videoServer.BaseURL()
}

// GetVideosFromHomeFolder returns all video files in the home folder (uses cache)
func (a *App) GetVideosFromHomeFolder() ([]video.File, error) {
	return a.videoCache.Get(a.config.HomeFolder)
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

	oldFolder := a.config.HomeFolder

	// Save config FIRST before making state changes
	a.config.HomeFolder = folderPath
	if err := a.saveConfig(); err != nil {
		a.config.HomeFolder = oldFolder // Rollback
		return "", fmt.Errorf("failed to save config: %w", err)
	}

	// Clear caches (now that save succeeded)
	a.videoCache.Invalidate()

	// Clear thumbnail cache asynchronously so folder selection isn't blocked
	go func() {
		if err := thumbnail.ClearCache(); err != nil {
			fmt.Printf("Warning: Failed to clear thumbnail cache: %v\n", err)
		}
	}()

	// Update watcher (with proper error handling)
	if a.videoWatcher != nil {
		// Stop watching old folder
		if oldFolder != "" {
			if err := a.videoWatcher.StopWatching(oldFolder); err != nil {
				fmt.Printf("Warning: Failed to stop watching old folder: %v\n", err)
				// Continue anyway - not critical
			}
		}

		// Start watching new folder - this IS critical
		if err := a.videoWatcher.StartWatching(folderPath); err != nil {
			// Critical failure - rollback everything
			a.config.HomeFolder = oldFolder
			a.saveConfig() // Try to restore config (best effort)

			// Try to restart old watcher (best effort)
			if oldFolder != "" {
				a.videoWatcher.StartWatching(oldFolder)
			}

			return "", fmt.Errorf("failed to watch folder: %w", err)
		}
	}

	return folderPath, nil
}

// GetHomeFolder returns the currently set home folder
func (a *App) GetHomeFolder() string {
	return a.config.HomeFolder
}

// OpenHomeFolder opens the home folder in the system file manager
func (a *App) OpenHomeFolder() error {
	return filesystem.OpenFolder(a.config.HomeFolder)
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
		if err := a.saveConfig(); err != nil {
			return "", fmt.Errorf("failed to save config: %w", err)
		}
	}

	return folderPath, nil
}

// GetExportFolder returns the last used export folder
func (a *App) GetExportFolder() string {
	return a.config.ExportFolder
}

// StartExport starts a new export job
func (a *App) StartExport(sourcePath, outputPath, fileName string, startTime, endTime float64, targetSizeMB int) (string, error) {
	return a.exportManager.StartExport(sourcePath, outputPath, fileName, startTime, endTime, targetSizeMB)
}

// GetExportJobs returns all export jobs
func (a *App) GetExportJobs() []*config.ExportJob {
	return a.exportManager.GetJobs()
}

// GetExportPreferences returns the user's saved export preferences
func (a *App) GetExportPreferences() *config.ExportPreferences {
	if a.config.ExportPreferences == nil {
		// Return default preferences
		return &config.ExportPreferences{
			Preset:     "10mb",
			TargetSize: 10,
		}
	}
	return a.config.ExportPreferences
}

// SaveExportPreferences saves the user's export preferences
func (a *App) SaveExportPreferences(preset string, targetSize int) error {
	a.config.ExportPreferences = &config.ExportPreferences{
		Preset:     preset,
		TargetSize: targetSize,
	}
	return a.saveConfig()
}

// OpenExportedVideo opens the exported video file with the default application
func (a *App) OpenExportedVideo(filePath string) error {
	return filesystem.OpenFile(filePath)
}

// ShowExportInFolder opens the file manager and highlights the file
func (a *App) ShowExportInFolder(filePath string) error {
	return filesystem.ShowInFolder(filePath)
}

// DeleteExportJob removes a single export job
func (a *App) DeleteExportJob(jobID string) error {
	return a.exportManager.DeleteJob(jobID)
}

// ClearAllExportJobs removes all export jobs
func (a *App) ClearAllExportJobs() error {
	return a.exportManager.ClearAllJobs()
}
