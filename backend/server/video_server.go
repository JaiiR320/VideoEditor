package server

import (
	"VideoEditor/backend/video"
	"context"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

const defaultAddr = "127.0.0.1:9876"

// VideoServer wraps the HTTP server for serving videos and thumbnails
type VideoServer struct {
	server             *http.Server
	listener           net.Listener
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

// Start starts the HTTP server, trying port 9876 first then falling back to any available port
func (vs *VideoServer) Start() error {
	mux := http.NewServeMux()

	mux.HandleFunc("/video", vs.handleVideoRequest)
	mux.HandleFunc("/thumbnail/", vs.handleThumbnailRequest)

	// Try the default address first, fall back to OS-assigned port
	listener, err := net.Listen("tcp", defaultAddr)
	if err != nil {
		fmt.Printf("Port 9876 unavailable, selecting an open port: %v\n", err)
		listener, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			return fmt.Errorf("failed to start video server: %w", err)
		}
	}
	vs.listener = listener

	vs.server = &http.Server{
		Handler: mux,
	}

	fmt.Printf("Video server listening on %s\n", vs.listener.Addr().String())

	go func() {
		if err := vs.server.Serve(vs.listener); err != nil && err != http.ErrServerClosed {
			fmt.Printf("Video server error: %v\n", err)
		}
	}()

	return nil
}

// BaseURL returns the base URL of the running video server (e.g. "http://127.0.0.1:9876")
func (vs *VideoServer) BaseURL() string {
	if vs.listener == nil {
		return ""
	}
	return fmt.Sprintf("http://%s", vs.listener.Addr().String())
}

// Stop gracefully shuts down the HTTP server
func (vs *VideoServer) Stop(ctx context.Context) error {
	if vs.server == nil {
		return nil
	}

	if ctx == nil {
		ctx = context.Background()
	}

	err := vs.server.Shutdown(ctx)
	vs.server = nil
	return err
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
	return video.GetMimeType(ext)
}
