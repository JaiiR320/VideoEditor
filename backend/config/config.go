package config

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

// Config holds user preferences
type Config struct {
	HomeFolder        string                `json:"homeFolder"`
	ExportFolder      string                `json:"exportFolder,omitempty"`
	ExportJobs        map[string]*ExportJob `json:"exportJobs,omitempty"`
	ExportPreferences *ExportPreferences    `json:"exportPreferences,omitempty"`
}

// ExportPreferences holds user's export settings
type ExportPreferences struct {
	Preset     string `json:"preset"`     // "10mb", "25mb", "nocompression", or "custom"
	TargetSize int    `json:"targetSize"` // In MB, or -1 for no compression
}

// ExportJob represents an export task
type ExportJob struct {
	ID         string  `json:"id"`
	FileName   string  `json:"fileName"`
	Status     string  `json:"status"` // "pending", "processing", "completed", "failed"
	ErrorMsg   string  `json:"errorMsg,omitempty"`
	OutputPath string  `json:"outputPath"`
	StartTime  float64 `json:"startTime"`
	EndTime    float64 `json:"endTime"`
	TargetSize int     `json:"targetSize"` // In MB, or -1 for no compression
	ActualSize int64   `json:"actualSize,omitempty"` // Actual file size in bytes
	CreatedAt  string  `json:"createdAt"`            // Changed from time.Time to string for JSON compatibility
}

// Load loads the config from the user's config directory
func Load() (*Config, string, error) {
	// Get user config directory
	configDir, err := os.UserConfigDir()
	if err != nil {
		return &Config{}, "", fmt.Errorf("failed to get config dir: %w", err)
	}

	// Create app config directory if it doesn't exist
	appConfigDir := filepath.Join(configDir, "VideoEditor")
	os.MkdirAll(appConfigDir, 0755)

	configPath := filepath.Join(appConfigDir, "config.json")

	// Load config file
	data, err := os.ReadFile(configPath)
	if err != nil {
		// Config doesn't exist yet, create new one
		return &Config{}, configPath, nil
	}

	// Parse config
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		fmt.Printf("Failed to parse config: %v\n", err)
		return &Config{}, configPath, nil
	}

	return &cfg, configPath, nil
}

// Save saves the config to disk
func Save(configPath string, cfg *Config) error {
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(configPath, data, 0644)
}
