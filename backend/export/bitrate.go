package export

import "math"

// CalculateBitrate calculates video bitrate to hit target file size
func CalculateBitrate(targetSizeMB int, durationSeconds float64) int {
	// Reduce target by 10% to account for container overhead, bitrate variance, and metadata
	// This ensures the final file stays under the user's target size
	targetBits := float64(targetSizeMB) * 8 * 1024 * 1024 * 0.90

	// Reserve space for audio (128kbps)
	audioBits := 128 * 1024 * durationSeconds

	// Calculate video bitrate
	videoBits := targetBits - audioBits
	videoBitrate := videoBits / durationSeconds / 1024 // Convert to kbps

	return int(math.Max(100, videoBitrate)) // Minimum 100kbps
}
