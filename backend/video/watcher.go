package video

import (
	"fmt"
	"os"
	"path/filepath"
	"sync"

	"github.com/fsnotify/fsnotify"
)

// Watcher watches for file system changes in the video folder
type Watcher struct {
	watcher           *fsnotify.Watcher
	mutex             sync.Mutex
	onFileChange      func([]File) // Callback when files change
	onThumbnailDelete func(string) // Callback to delete thumbnail for a video path
	cache             *Cache
	watchedFolders    map[string]bool // Track which folders are being watched
}

// NewWatcher creates a new file system watcher
func NewWatcher(cache *Cache, onFileChange func([]File), onThumbnailDelete func(string)) (*Watcher, error) {
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		return nil, fmt.Errorf("failed to create file watcher: %w", err)
	}

	w := &Watcher{
		watcher:           watcher,
		cache:             cache,
		onFileChange:      onFileChange,
		onThumbnailDelete: onThumbnailDelete,
		watchedFolders:    make(map[string]bool),
	}

	// Start watching for events in a goroutine
	go w.watchFileEvents()

	return w, nil
}

// watchFileEvents handles file system events
func (w *Watcher) watchFileEvents() {
	if w.watcher == nil {
		return
	}

	for {
		select {
		case event, ok := <-w.watcher.Events:
			if !ok {
				return
			}

			// Check if this is a video file
			ext := filepath.Ext(event.Name)
			if !IsVideoFile(ext) {
				continue
			}

			// Handle Create, Remove, and Rename events
			if event.Op&fsnotify.Create == fsnotify.Create ||
				event.Op&fsnotify.Remove == fsnotify.Remove ||
				event.Op&fsnotify.Rename == fsnotify.Rename {

				fmt.Printf("Video folder changed: %s %s\n", event.Op, event.Name)

				// Delete thumbnail if video was removed or renamed
				if event.Op&fsnotify.Remove == fsnotify.Remove || event.Op&fsnotify.Rename == fsnotify.Rename {
					if w.onThumbnailDelete != nil {
						w.onThumbnailDelete(event.Name)
					}
				}

				// Invalidate cache
				w.cache.Invalidate()

				// Get the folder path from the event (parent directory of the file)
				folderPath := filepath.Dir(event.Name)

				// Reload videos from disk
				videos, err := w.cache.LoadFromDisk(folderPath)
				if err != nil {
					fmt.Printf("Failed to reload videos: %v\n", err)
					continue
				}

				// Notify via callback
				if w.onFileChange != nil {
					w.onFileChange(videos)
				}
			}

		case err, ok := <-w.watcher.Errors:
			if !ok {
				return
			}
			fmt.Printf("File watcher error: %v\n", err)
		}
	}
}

// StartWatching starts watching the specified folder for changes
func (w *Watcher) StartWatching(folderPath string) error {
	w.mutex.Lock()
	defer w.mutex.Unlock()

	if w.watcher == nil {
		return fmt.Errorf("watcher not initialized")
	}

	// Check if folder exists
	if _, err := os.Stat(folderPath); os.IsNotExist(err) {
		return fmt.Errorf("folder does not exist: %s", folderPath)
	}

	// Add folder to watcher
	err := w.watcher.Add(folderPath)
	if err != nil {
		return fmt.Errorf("failed to watch folder %s: %w", folderPath, err)
	}

	w.watchedFolders[folderPath] = true
	fmt.Printf("✓ Now watching folder for changes: %s\n", folderPath)
	return nil
}

// StopWatching stops watching the current folder
func (w *Watcher) StopWatching(folderPath string) error {
	w.mutex.Lock()
	defer w.mutex.Unlock()

	if w.watcher == nil || folderPath == "" {
		return nil
	}

	// Remove the folder from watcher
	err := w.watcher.Remove(folderPath)
	if err != nil {
		return fmt.Errorf("failed to stop watching folder: %w", err)
	}

	delete(w.watchedFolders, folderPath)
	fmt.Printf("✓ Stopped watching folder: %s\n", folderPath)
	return nil
}

// Close closes the watcher
func (w *Watcher) Close() error {
	w.mutex.Lock()
	defer w.mutex.Unlock()

	if w.watcher == nil {
		return nil
	}

	return w.watcher.Close()
}
