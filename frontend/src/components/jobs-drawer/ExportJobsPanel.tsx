import { useMemo } from "react";
import { config } from "../../../wailsjs/go/models";
import {
  OpenExportedVideo,
  ShowExportInFolder,
  DeleteExportJob,
  ClearAllExportJobs,
} from "../../../wailsjs/go/backend/App";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime, formatFileSize, formatDate } from "@/lib/formatters";
import { ExportJobCard } from "./ExportJobCard";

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
        return "text-muted-foreground";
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

  // Sort and pre-format values (newest first)
  const derivedJobs = useMemo(() => {
    return [...jobs]
      .sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return timeB - timeA;
      })
      .map((job) => ({
        job,
        statusColor: getStatusColor(job.status),
        statusIcon: getStatusIcon(job.status),
        durationLabel: formatTime(job.endTime - job.startTime),
        targetSizeLabel:
          job.targetSize === -1 ? "No Compression" : `${job.targetSize} MB`,
        actualSizeLabel: job.actualSize ? formatFileSize(job.actualSize) : null,
        clipRangeLabel: `${formatTime(job.startTime)} - ${formatTime(job.endTime)}`,
        createdLabel: formatDate(job.createdAt),
      }));
  }, [jobs]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-border bg-card border-b p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-foreground text-lg font-semibold">
              Export Jobs
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              {jobs.length} {jobs.length === 1 ? "job" : "jobs"}
            </p>
          </div>
          {jobs.length > 0 && (
            <Button
              type="button"
              onClick={handleClearAll}
              variant="destructive"
              size="sm"
              className="border-destructive/50 bg-destructive/80 text-destructive-foreground hover:bg-destructive focus-visible:ring-destructive/30 border"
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
          <div className="text-muted-foreground flex h-full items-center justify-center">
            <div className="p-4 text-center">
              <p className="text-sm">No export jobs yet</p>
              <p className="mt-2 text-xs">Export a clip to see it here</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 p-4">
            {derivedJobs.map(
              ({
                job,
                statusColor,
                statusIcon,
                durationLabel,
                targetSizeLabel,
                actualSizeLabel,
                clipRangeLabel,
                createdLabel,
              }) => (
                <ExportJobCard
                  key={job.id}
                  job={job}
                  statusColor={statusColor}
                  statusIcon={statusIcon}
                  durationLabel={durationLabel}
                  targetSizeLabel={targetSizeLabel}
                  actualSizeLabel={actualSizeLabel}
                  clipRangeLabel={clipRangeLabel}
                  createdLabel={createdLabel}
                  onDelete={() => handleDeleteJob(job.id)}
                  onOpenVideo={() =>
                    OpenExportedVideo(job.outputPath).catch((err) =>
                      console.error("Failed to open video:", err),
                    )
                  }
                  onShowInFolder={() =>
                    ShowExportInFolder(job.outputPath).catch((err) =>
                      console.error("Failed to show in folder:", err),
                    )
                  }
                />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
