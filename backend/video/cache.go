package video

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"
)

// File represents a video file in the home folder
type File struct {
	Name         string    `json:"name"`
	Path         string    `json:"path"`
	Size         int64     `json:"size"`
	ModifiedTime time.Time `json:"modifiedTime"`
}

// FileData contains the video file information for playback
type FileData struct {
	URL      string `json:"url"`
	FileName string `json:"fileName"`
}

// Cache manages video file caching
type Cache struct {
	videos []File
	mutex  sync.RWMutex
}

// NewCache creates a new video cache
func NewCache() *Cache {
	return &Cache{}
}

// Get returns cached videos if available, otherwise loads from disk
func (c *Cache) Get(homeFolder string) ([]File, error) {
	// Check if we have cached videos
	c.mutex.RLock()
	if len(c.videos) > 0 {
		cachedVideos := c.videos
		c.mutex.RUnlock()
		fmt.Printf("✓ Returning %d videos from cache\n", len(cachedVideos))
		return cachedVideos, nil
	}
	c.mutex.RUnlock()

	// No cache, load videos
	fmt.Println("⟳ Loading videos from disk (cache empty)...")
	return c.LoadFromDisk(homeFolder)
}

// LoadFromDisk loads videos from disk and updates the cache
func (c *Cache) LoadFromDisk(homeFolder string) ([]File, error) {
	if homeFolder == "" {
		return []File{}, nil
	}

	// Check if folder exists
	if _, err := os.Stat(homeFolder); os.IsNotExist(err) {
		return nil, fmt.Errorf("home folder does not exist")
	}

	var videos []File

	// Read directory
	entries, err := os.ReadDir(homeFolder)
	if err != nil {
		return nil, fmt.Errorf("failed to read directory: %w", err)
	}

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		ext := filepath.Ext(entry.Name())
		if !IsVideoFile(ext) {
			continue
		}

		fullPath := filepath.Join(homeFolder, entry.Name())
		info, err := entry.Info()
		if err != nil {
			fmt.Printf("⚠ Warning: Failed to stat video file %s: %v\n", entry.Name(), err)
			continue
		}

		videos = append(videos, File{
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
	c.mutex.Lock()
	c.videos = videos
	c.mutex.Unlock()

	fmt.Printf("✓ Loaded %d videos from disk and cached them\n", len(videos))
	return videos, nil
}

// Invalidate clears the cache
func (c *Cache) Invalidate() {
	c.mutex.Lock()
	c.videos = nil
	c.mutex.Unlock()
}
