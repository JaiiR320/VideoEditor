package export

import (
	"VideoEditor/backend/config"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"sync"
	"time"
)

// Manager handles export job management
type Manager struct {
	jobs       map[string]*config.ExportJob
	mutex      sync.RWMutex
	onProgress func(jobID, status string, progress float64)
	onComplete func(jobID string, actualSize int64)
	saveConfig func() error
}

// NewManager creates a new export manager
func NewManager(onProgress func(string, string, float64), onComplete func(string, int64), saveConfig func() error) *Manager {
	return &Manager{
		jobs:       make(map[string]*config.ExportJob),
		onProgress: onProgress,
		onComplete: onComplete,
		saveConfig: saveConfig,
	}
}

// LoadJobs loads export jobs from config
func (m *Manager) LoadJobs(jobs map[string]*config.ExportJob) {
	if jobs != nil {
		m.mutex.Lock()
		m.jobs = jobs
		m.mutex.Unlock()
	}
}

// GetJobs returns all export jobs
func (m *Manager) GetJobs() []*config.ExportJob {
	m.mutex.RLock()
	defer m.mutex.RUnlock()

	jobs := make([]*config.ExportJob, 0, len(m.jobs))
	for _, job := range m.jobs {
		jobs = append(jobs, job)
	}
	return jobs
}

// GetJobsMap returns the jobs map for config saving
func (m *Manager) GetJobsMap() map[string]*config.ExportJob {
	m.mutex.RLock()
	defer m.mutex.RUnlock()
	return m.jobs
}

// StartExport starts a new export job
func (m *Manager) StartExport(sourcePath, outputPath, fileName string, startTime, endTime float64, targetSizeMB int) (string, error) {
	jobID := fmt.Sprintf("%d", time.Now().UnixNano())

	job := &config.ExportJob{
		ID:         jobID,
		FileName:   fileName,
		Status:     "pending",
		Progress:   0,
		OutputPath: filepath.Join(outputPath, fileName+".mp4"),
		StartTime:  startTime,
		EndTime:    endTime,
		TargetSize: targetSizeMB,
		CreatedAt:  time.Now().Format(time.RFC3339),
	}

	m.mutex.Lock()
	m.jobs[jobID] = job
	m.mutex.Unlock()

	// Save config to persist export job
	m.saveConfig()

	// Emit event so frontend knows about the new job immediately
	if m.onProgress != nil {
		m.onProgress(jobID, "pending", 0.0)
	}

	// Start export in background
	go m.processExport(jobID, sourcePath)

	return jobID, nil
}

// processExport handles the FFmpeg export process
func (m *Manager) processExport(jobID, sourcePath string) {
	m.mutex.Lock()
	job := m.jobs[jobID]
	m.mutex.Unlock()

	if job == nil {
		return
	}

	// Update status to processing
	m.updateJobStatus(jobID, "processing", 0, "")

	// Calculate duration and bitrate
	duration := job.EndTime - job.StartTime
	targetBitrate := CalculateBitrate(job.TargetSize, duration)

	// Build FFmpeg command
	args := []string{
		"-i", sourcePath,
		"-ss", fmt.Sprintf("%.3f", job.StartTime),
		"-t", fmt.Sprintf("%.3f", duration),
		"-c:v", "libx264",
		"-b:v", fmt.Sprintf("%dk", targetBitrate),
		"-c:a", "aac",
		"-b:a", "128k",
		"-movflags", "+faststart",
		"-y",
		job.OutputPath,
	}

	cmd := exec.Command("ffmpeg", args...)

	err := cmd.Run()

	if err != nil {
		m.updateJobStatus(jobID, "failed", 0, err.Error())
		return
	}

	// Get the actual file size
	var actualSize int64
	fileInfo, err := os.Stat(job.OutputPath)
	if err == nil {
		actualSize = fileInfo.Size()
		m.mutex.Lock()
		if job, exists := m.jobs[jobID]; exists {
			job.ActualSize = actualSize
		}
		m.mutex.Unlock()
	}

	// Mark as completed
	m.updateJobStatus(jobID, "completed", 100, "")

	// Emit completion event with actual file size
	if m.onComplete != nil {
		m.onComplete(jobID, actualSize)
	}
}

// updateJobStatus updates job status and emits event
func (m *Manager) updateJobStatus(jobID, status string, progress float64, errorMsg string) {
	m.mutex.Lock()
	if job, exists := m.jobs[jobID]; exists {
		job.Status = status
		job.Progress = progress
		job.ErrorMsg = errorMsg
	}
	m.mutex.Unlock()

	// Save config to persist job status changes
	m.saveConfig()

	if m.onProgress != nil {
		m.onProgress(jobID, status, progress)
	}
}

// CancelExport cancels an export job
func (m *Manager) CancelExport(jobID string) error {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	if job, exists := m.jobs[jobID]; exists {
		job.Status = "cancelled"
		return nil
	}
	return fmt.Errorf("job not found")
}
