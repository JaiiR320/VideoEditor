import { config } from "../../../wailsjs/go/models";
import {
  OpenExportedVideo,
  ShowExportInFolder,
  DeleteExportJob,
  ClearAllExportJobs,
} from "../../../wailsjs/go/backend/App";
import { PlayCircle, Folder, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime, formatFileSize, formatDate } from "@/lib/formatters";

interface ExportJobsPanelProps {
  jobs: config.ExportJob[];
  onJobsChanged: () => void;
}

export function ExportJobsPanel({ jobs, onJobsChanged }: ExportJobsPanelProps) {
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

  const handleDeleteJob = async (jobID: string) => {
    try {
      await DeleteExportJob(jobID);
      onJobsChanged();
    } catch (error) {
      console.error("Failed to delete job:", error);
    }
  };

  const handleClearAll = async () => {
    try {
      await ClearAllExportJobs();
      onJobsChanged();
    } catch (error) {
      console.error("Failed to clear all jobs:", error);
    }
  };

  // Sort jobs by creation time (newest first)
  const sortedJobs = [...jobs].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-700 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Export Jobs</h2>
            <p className="mt-1 text-xs text-slate-400">
              {jobs.length} {jobs.length === 1 ? "job" : "jobs"}
            </p>
          </div>
          {jobs.length > 0 && (
            <Button
              type="button"
              onClick={handleClearAll}
              variant="destructive"
              size="sm"
              className="border border-red-900/60 bg-red-900/70 text-red-50 hover:bg-red-800 focus-visible:ring-red-500/40"
              title="Clear all jobs"
            >
              <Trash2 />
              Clear All
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {jobs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-400">
            <div className="p-4 text-center">
              <p className="text-sm">No export jobs yet</p>
              <p className="mt-2 text-xs">Export a clip to see it here</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 p-4">
            {sortedJobs.map((job) => (
              <div
                key={job.id}
                className="space-y-2 rounded-lg border border-slate-700 bg-slate-900 p-3"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-medium text-white">
                      {job.fileName}
                    </h3>
                    <p className="truncate text-xs text-slate-400">
                      {job.outputPath}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-lg ${getStatusColor(job.status)}`}
                      title={job.status}
                    >
                      {getStatusIcon(job.status)}
                    </span>
                    <Button
                      type="button"
                      onClick={() => handleDeleteJob(job.id)}
                      variant="destructive"
                      size="icon-sm"
                      className="border border-red-900/60 bg-red-900/70 text-red-50 hover:bg-red-800 focus-visible:ring-red-500/40"
                      title="Delete job"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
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
                    <span className="text-xs text-white">
                      {formatTime(job.startTime)} - {formatTime(job.endTime)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Created:</span>
                    <span className="text-xs text-white">
                      {formatDate(job.createdAt)}
                    </span>
                  </div>

                  {job.errorMsg && (
                    <div className="mt-2 rounded border border-red-700/50 bg-red-900/20 p-2">
                      <p className="text-xs text-red-400">{job.errorMsg}</p>
                    </div>
                  )}
                </div>

                {/* Action buttons for completed jobs */}
                {job.status === "completed" && (
                  <div className="mt-2 flex gap-2">
                    <Button
                      type="button"
                      onClick={() =>
                        OpenExportedVideo(job.outputPath).catch((err) =>
                          console.error("Failed to open video:", err),
                        )
                      }
                      variant="secondary"
                      size="sm"
                      className="flex-1 border border-blue-900/40 bg-blue-900/60 text-white hover:bg-blue-800"
                      title="Open video"
                    >
                      <PlayCircle />
                      Open Video
                    </Button>
                    <Button
                      type="button"
                      onClick={() =>
                        ShowExportInFolder(job.outputPath).catch((err) =>
                          console.error("Failed to show in folder:", err),
                        )
                      }
                      variant="secondary"
                      size="sm"
                      className="flex-1 border border-blue-900/40 bg-blue-900/60 text-white hover:bg-blue-800"
                      title="Open location"
                    >
                      <Folder />
                      Show in Folder
                    </Button>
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
