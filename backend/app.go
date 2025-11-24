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
	a.initExportManager()
	a.initVideoCache()
	a.startVideoServer()
	a.initFileWatcher()

	// Start watching home folder if it's already set
	if a.config.HomeFolder != "" {
		a.videoWatcher.StartWatching(a.config.HomeFolder)
	}
}

// Shutdown is called when the app closes
func (a *App) Shutdown(ctx context.Context) {
	if a.videoWatcher != nil {
		a.videoWatcher.Close()
	}
}

// loadConfig loads the config from the user's config directory
func (a *App) loadConfig() {
	cfg, configPath, err := config.Load()
	if err != nil {
		fmt.Printf("Failed to load config: %v\n", err)
		a.config = &config.Config{}
		return
	}

	a.config = cfg
	a.configPath = configPath
}

// saveConfig saves the config to disk
func (a *App) saveConfig() error {
	// Sync export jobs to config before saving
	if a.exportManager != nil {
		a.config.ExportJobs = a.exportManager.GetJobsMap()
	}

	return config.Save(a.configPath, a.config)
}

// initExportManager initializes the export manager
func (a *App) initExportManager() {
	a.exportManager = export.NewManager(
		func(jobID, status string, progress float64) {
			runtime.EventsEmit(a.ctx, "export:progress", jobID, status, progress)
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
	a.videoServer.Start()
}

// initFileWatcher initializes the file system watcher
func (a *App) initFileWatcher() {
	var err error
	a.videoWatcher, err = video.NewWatcher(a.videoCache, func(videos []video.File) {
		// Emit event to frontend with updated video list
		runtime.EventsEmit(a.ctx, "videos:updated", videos)
	})
	if err != nil {
		fmt.Printf("Failed to create file watcher: %v\n", err)
	}
}

// Greet returns a greeting for the given name
func (a *App) Greet(name string) string {
	return fmt.Sprintf("Hello %s, It's show time!", name)
}

// OpenVideoFile opens a file dialog and returns the video URL
func (a *App) OpenVideoFile() (*video.FileData, error) {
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

	return &video.FileData{
		URL:      "http://127.0.0.1:9876/video",
		FileName: filepath.Base(filePath),
	}, nil
}

// LoadVideoFromPath loads a video file from a given path
func (a *App) LoadVideoFromPath(filePath string) (*video.FileData, error) {
	// Store the current file path
	a.currentFilePath = filePath

	return video.LoadFromPath(filePath)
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

	// Stop watching old folder
	if a.config.HomeFolder != "" {
		a.videoWatcher.StopWatching(a.config.HomeFolder)
	}

	// Save to config
	a.config.HomeFolder = folderPath
	if err := a.saveConfig(); err != nil {
		return "", fmt.Errorf("failed to save config: %w", err)
	}

	// Clear video cache when folder changes
	a.videoCache.Invalidate()

	// Start watching new folder
	a.videoWatcher.StartWatching(folderPath)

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
		a.saveConfig()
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

// CancelExport cancels an export job
func (a *App) CancelExport(jobID string) error {
	return a.exportManager.CancelExport(jobID)
}

// GetExportPreferences returns the user's saved export preferences
func (a *App) GetExportPreferences() *config.ExportPreferences {
	return export.GetPreferences(a.config)
}

// SaveExportPreferences saves the user's export preferences
func (a *App) SaveExportPreferences(preset string, targetSize int) error {
	export.SavePreferences(a.config, preset, targetSize)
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
