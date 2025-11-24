package filesystem

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
)

// OpenFile opens a file with the default application
func OpenFile(filePath string) error {
	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("cmd", "/c", "start", "", filePath)
	case "darwin":
		cmd = exec.Command("open", filePath)
	default: // linux
		cmd = exec.Command("xdg-open", filePath)
	}

	return cmd.Start()
}

// ShowInFolder opens the file manager and highlights the file
func ShowInFolder(filePath string) error {
	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("explorer", "/select,", filePath)
	case "darwin":
		cmd = exec.Command("open", "-R", filePath)
	default: // linux
		// Most Linux file managers don't support selecting a file, so just open the directory
		dir := filepath.Dir(filePath)
		cmd = exec.Command("xdg-open", dir)
	}

	return cmd.Start()
}

// OpenFolder opens a folder in the system file manager
func OpenFolder(folderPath string) error {
	if folderPath == "" {
		return fmt.Errorf("no folder path provided")
	}

	var cmd *exec.Cmd

	switch os := os.Getenv("GOOS"); os {
	case "windows":
		cmd = exec.Command("explorer", folderPath)
	case "darwin":
		cmd = exec.Command("open", folderPath)
	default: // linux
		cmd = exec.Command("xdg-open", folderPath)
	}

	return cmd.Start()
}
