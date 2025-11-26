import { PlayCircle, Folder, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { config } from "../../../wailsjs/go/models";

interface ExportJobCardProps {
  job: config.ExportJob;
  statusColor: string;
  statusIcon: string;
  durationLabel: string;
  targetSizeLabel: string;
  actualSizeLabel: string | null;
  clipRangeLabel: string;
  createdLabel: string;
  onDelete: () => void;
  onOpenVideo: () => void;
  onShowInFolder: () => void;
}

export function ExportJobCard({
  job,
  statusColor,
  statusIcon,
  durationLabel,
  targetSizeLabel,
  actualSizeLabel,
  clipRangeLabel,
  createdLabel,
  onDelete,
  onOpenVideo,
  onShowInFolder,
}: ExportJobCardProps) {
  return (
    <div
      className="border-border bg-card/80 space-y-2 rounded-lg border p-3"
      style={{ minHeight: 168 }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-foreground truncate text-sm font-medium">
            {job.fileName}
          </h3>
          <p className="text-muted-foreground truncate text-xs">
            {job.outputPath}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`text-lg ${statusColor}`} title={job.status}>
            {statusIcon}
          </span>
          <Button
            type="button"
            onClick={onDelete}
            variant="destructive"
            size="icon-sm"
            className="border-destructive/50 bg-destructive/80 text-destructive-foreground hover:bg-destructive focus-visible:ring-destructive/30 border"
            title="Delete job"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Status:</span>
          <span className={`font-medium ${statusColor}`}>{job.status}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-muted-foreground">Duration:</span>
          <span className="text-foreground">{durationLabel}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-muted-foreground">Target Size:</span>
          <span className="text-foreground">{targetSizeLabel}</span>
        </div>

        {job.status === "completed" && actualSizeLabel && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Actual Size:</span>
            <span className="text-foreground">{actualSizeLabel}</span>
          </div>
        )}

        <div className="flex justify-between">
          <span className="text-muted-foreground">Clip Range:</span>
          <span className="text-foreground text-xs">{clipRangeLabel}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-muted-foreground">Created:</span>
          <span className="text-foreground text-xs">{createdLabel}</span>
        </div>

        {job.errorMsg && (
          <div className="border-destructive/40 bg-destructive/10 mt-2 rounded border p-2">
            <p className="text-destructive text-xs">{job.errorMsg}</p>
          </div>
        )}
      </div>

      {job.status === "completed" && (
        <div className="mt-2 flex gap-2">
          <Button
            type="button"
            onClick={onOpenVideo}
            variant="secondary"
            size="sm"
            className="border-border bg-secondary text-foreground hover:bg-secondary/80 flex-1 border"
            title="Open video"
          >
            <PlayCircle />
            Open Video
          </Button>
          <Button
            type="button"
            onClick={onShowInFolder}
            variant="secondary"
            size="sm"
            className="border-border bg-secondary text-foreground hover:bg-secondary/80 flex-1 border"
            title="Open location"
          >
            <Folder />
            Show in Folder
          </Button>
        </div>
      )}
    </div>
  );
}
