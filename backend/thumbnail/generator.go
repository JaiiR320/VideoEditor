package thumbnail

import (
	"crypto/md5"
	"encoding/hex"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
)

// getThumbnailPath returns the cache path for a video file's thumbnail
func getThumbnailPath(videoPath string) (string, error) {
	cacheDir, err := os.UserCacheDir()
	if err != nil {
		return "", fmt.Errorf("failed to get cache dir: %w", err)
	}
	thumbnailDir := filepath.Join(cacheDir, "VideoEditor", "thumbnails")
	hash := md5.Sum([]byte(videoPath))
	return filepath.Join(thumbnailDir, hex.EncodeToString(hash[:])+".jpg"), nil
}

// Generate creates a thumbnail for a video file using FFmpeg
func Generate(videoPath string) ([]byte, error) {
	// Get thumbnail path
	thumbnailPath, err := getThumbnailPath(videoPath)
	if err != nil {
		return nil, err
	}

	// Create thumbnail cache directory
	thumbnailDir := filepath.Dir(thumbnailPath)
	os.MkdirAll(thumbnailDir, 0755)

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

// Delete removes the cached thumbnail for a specific video file
func Delete(videoPath string) error {
	thumbnailPath, err := getThumbnailPath(videoPath)
	if err != nil {
		return err
	}

	// Check if thumbnail exists
	if _, err := os.Stat(thumbnailPath); os.IsNotExist(err) {
		return nil // Already deleted, no error
	}

	// Delete the thumbnail
	if err := os.Remove(thumbnailPath); err != nil {
		return fmt.Errorf("failed to delete thumbnail: %w", err)
	}

	fmt.Printf("✓ Deleted thumbnail for: %s\n", filepath.Base(videoPath))
	return nil
}

// ClearCache removes all cached thumbnails
func ClearCache() error {
	cacheDir, err := os.UserCacheDir()
	if err != nil {
		return fmt.Errorf("failed to get cache dir: %w", err)
	}
	thumbnailDir := filepath.Join(cacheDir, "VideoEditor", "thumbnails")

	// Check if directory exists
	if _, err := os.Stat(thumbnailDir); os.IsNotExist(err) {
		return nil // Already cleared, no error
	}

	// Remove the entire thumbnails directory
	if err := os.RemoveAll(thumbnailDir); err != nil {
		return fmt.Errorf("failed to clear thumbnail cache: %w", err)
	}

	fmt.Println("✓ Cleared entire thumbnail cache")
	return nil
}
