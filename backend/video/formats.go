package video

import "strings"

// SupportedFormats maps video file extensions to their MIME types
var SupportedFormats = map[string]string{
	".mp4":  "video/mp4",
	".avi":  "video/x-msvideo",
	".mov":  "video/quicktime",
	".mkv":  "video/x-matroska",
	".webm": "video/webm",
	".flv":  "video/x-flv",
	".wmv":  "video/x-ms-wmv",
	".m4v":  "video/mp4",
}

// IsVideoFile checks if a file extension is a supported video format
func IsVideoFile(ext string) bool {
	_, exists := SupportedFormats[strings.ToLower(ext)]
	return exists
}

// GetMimeType returns the MIME type for a video file extension
func GetMimeType(ext string) string {
	if mime, ok := SupportedFormats[strings.ToLower(ext)]; ok {
		return mime
	}
	return "video/mp4" // Default fallback
}
