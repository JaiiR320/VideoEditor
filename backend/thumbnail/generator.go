package thumbnail

import (
	"crypto/md5"
	"encoding/hex"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
)

// Generate creates a thumbnail for a video file using FFmpeg
func Generate(videoPath string) ([]byte, error) {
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
