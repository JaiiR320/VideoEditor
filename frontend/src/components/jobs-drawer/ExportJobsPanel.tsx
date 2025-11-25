import { config } from "../../../wailsjs/go/models";
import {
  OpenExportedVideo,
  ShowExportInFolder,
} from "../../../wailsjs/go/backend/App";
import { PlayCircleIcon, FolderIcon } from "@/components/icons";
import { formatTime, formatFileSize, formatDate } from "@/lib/formatters";

interface ExportJobsPanelProps {
  jobs: config.ExportJob[];
}

export function ExportJobsPanel({ jobs }: ExportJobsPanelProps) {
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "completed":
        return "text-green-400";
      case "processing":
        return "text-blue-400";
      case "failed":
        return "text-red-400";
      case "pending":
        return "text-yellow-400";
      default:
        return "text-slate-400";
    }
  };

  const getStatusIcon = (status: string): string => {
    switch (status) {
      case "completed":
        return "✓";
      case "processing":
        return "⟳";
      case "failed":
        return "✗";
      case "pending":
        return "⋯";
      default:
        return "?";
    }
  };

  // Sort jobs by creation time (newest first)
  const sortedJobs = [...jobs].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-lg font-semibold text-white">Export Jobs</h2>
        <p className="text-xs text-slate-400 mt-1">
          {jobs.length} {jobs.length === 1 ? "job" : "jobs"}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {jobs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-400">
            <div className="text-center p-4">
              <p className="text-sm">No export jobs yet</p>
              <p className="text-xs mt-2">Export a clip to see it here</p>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {sortedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-slate-900 border border-slate-700 rounded-lg p-3 space-y-2"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-white truncate">
                      {job.fileName}
                    </h3>
                    <p className="text-xs text-slate-400 truncate">
                      {job.outputPath}
                    </p>
                  </div>
                  <span
                    className={`text-lg ${getStatusColor(job.status)} shrink-0`}
                    title={job.status}
                  >
                    {getStatusIcon(job.status)}
                  </span>
                </div>

                {/* Job details */}
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status:</span>
                    <span
                      className={`font-medium ${getStatusColor(job.status)}`}
                    >
                      {job.status}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Duration:</span>
                    <span className="text-white">
                      {formatTime(job.endTime - job.startTime)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Target Size:</span>
                    <span className="text-white">{job.targetSize} MB</span>
                  </div>

                  {job.status === "completed" && job.actualSize && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Actual Size:</span>
                      <span className="text-white">
                        {formatFileSize(job.actualSize)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="text-slate-400">Clip Range:</span>
                    <span className="text-white text-xs">
                      {formatTime(job.startTime)} - {formatTime(job.endTime)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Created:</span>
                    <span className="text-white text-xs">
                      {formatDate(job.createdAt)}
                    </span>
                  </div>

                  {job.errorMsg && (
                    <div className="mt-2 p-2 bg-red-900/20 border border-red-700/50 rounded">
                      <p className="text-xs text-red-400">{job.errorMsg}</p>
                    </div>
                  )}
                </div>

                {/* Action buttons for completed jobs */}
                {job.status === "completed" && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() =>
                        OpenExportedVideo(job.outputPath).catch((err) =>
                          console.error("Failed to open video:", err),
                        )
                      }
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-md text-xs font-medium bg-slate-700 text-white hover:bg-slate-600 border border-slate-600 transition-colors"
                      title="Open video"
                    >
                      <PlayCircleIcon />
                      Open Video
                    </button>
                    <button
                      onClick={() =>
                        ShowExportInFolder(job.outputPath).catch((err) =>
                          console.error("Failed to show in folder:", err),
                        )
                      }
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-md text-xs font-medium bg-slate-700 text-white hover:bg-slate-600 border border-slate-600 transition-colors"
                      title="Open location"
                    >
                      <FolderIcon className="w-4 h-4" />
                      Show in Folder
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
