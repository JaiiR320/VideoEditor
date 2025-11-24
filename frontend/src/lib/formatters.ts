/**
 * Formats a time value in seconds to MM:SS.ms format
 * @param seconds - Time in seconds (can include decimals)
 * @returns Formatted time string (e.g., "1:23.45")
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
}

/**
 * Formats a file size in bytes to human-readable format
 * @param bytes - File size in bytes
 * @returns Formatted size string (e.g., "1.5 MB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

/**
 * Formats an ISO date string to a localized date and time
 * @param dateString - ISO date string
 * @returns Formatted date string (e.g., "1/15/2024, 2:30 PM")
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString();
}
