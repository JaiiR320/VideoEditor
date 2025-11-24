package server

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

// VideoServer wraps the HTTP server for serving videos and thumbnails
type VideoServer struct {
	server             *http.Server
	getCurrentFilePath func() string
	generateThumbnail  func(string) ([]byte, error)
}

// New creates a new video server
func New(getCurrentFilePath func() string, generateThumbnail func(string) ([]byte, error)) *VideoServer {
	return &VideoServer{
		getCurrentFilePath: getCurrentFilePath,
		generateThumbnail:  generateThumbnail,
	}
}

// Start starts the HTTP server on port 9876
func (vs *VideoServer) Start() {
	mux := http.NewServeMux()

	mux.HandleFunc("/video", vs.handleVideoRequest)
	mux.HandleFunc("/thumbnail/", vs.handleThumbnailRequest)

	vs.server = &http.Server{
		Addr:    "127.0.0.1:9876",
		Handler: mux,
	}

	go func() {
		if err := vs.server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			fmt.Printf("Video server error: %v\n", err)
		}
	}()
}

// handleVideoRequest serves the currently loaded video file
func (vs *VideoServer) handleVideoRequest(w http.ResponseWriter, r *http.Request) {
	currentFilePath := vs.getCurrentFilePath()
	if currentFilePath == "" {
		http.Error(w, "No video file loaded", http.StatusNotFound)
		return
	}

	// Get the file extension to determine MIME type
	ext := strings.ToLower(filepath.Ext(currentFilePath))
	mimeType := getMimeType(ext)

	// Open the file
	file, err := os.Open(currentFilePath)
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
	http.ServeContent(w, r, filepath.Base(currentFilePath), fileInfo.ModTime(), file)
}

// handleThumbnailRequest generates and serves video thumbnails
func (vs *VideoServer) handleThumbnailRequest(w http.ResponseWriter, r *http.Request) {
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
	thumbnailData, err := vs.generateThumbnail(videoPath)
	if err != nil {
		fmt.Printf("Failed to generate thumbnail for %s: %v\n", videoPath, err)
		http.Error(w, "Failed to generate thumbnail", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	w.Write(thumbnailData)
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
