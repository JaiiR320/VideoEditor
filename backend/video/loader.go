package video

import (
	"fmt"
	"os"
	"path/filepath"
)

// FileData contains the video file information
type FileData struct {
	URL      string `json:"url"`
	FileName string `json:"fileName"`
}

// LoadFromPath loads a video file from a given path
func LoadFromPath(filePath string) (*FileData, error) {
	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		return nil, fmt.Errorf("file does not exist")
	}

	return &FileData{
		URL:      "http://127.0.0.1:9876/video",
		FileName: filepath.Base(filePath),
	}, nil
}
