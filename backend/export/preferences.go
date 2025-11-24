package export

import "VideoEditor/backend/config"

// GetPreferences returns the user's saved export preferences
func GetPreferences(cfg *config.Config) *config.ExportPreferences {
	if cfg.ExportPreferences == nil {
		// Return default preferences
		return &config.ExportPreferences{
			Preset:     "10mb",
			TargetSize: 10,
		}
	}
	return cfg.ExportPreferences
}

// SavePreferences saves the user's export preferences
func SavePreferences(cfg *config.Config, preset string, targetSize int) {
	cfg.ExportPreferences = &config.ExportPreferences{
		Preset:     preset,
		TargetSize: targetSize,
	}
}
