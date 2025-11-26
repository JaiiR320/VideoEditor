import { formatTime } from "@/lib/formatters";
import type { VideoEditor } from "@/hooks/useVideoEditor";
import { Button } from "@/components/ui/button";

interface TimelineProps {
  fileName: string;
  videoEditor: VideoEditor;
  onShowShortcuts?: () => void;
}

export function Timeline({ fileName, videoEditor, onShowShortcuts }: TimelineProps) {
  if (videoEditor.duration === 0) {
    return null;
  }

  return (
    <div className="border-border bg-card space-y-4 border-t p-4">
      <div className="flex items-center justify-between">
        <div className="text-foreground text-lg font-medium">{fileName}</div>
        {onShowShortcuts && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onShowShortcuts}
            className="text-muted-foreground hover:text-foreground"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mr-1.5"
            >
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="M6 8h.01" />
              <path d="M10 8h.01" />
              <path d="M14 8h.01" />
              <path d="M18 8h.01" />
              <path d="M8 12h.01" />
              <path d="M12 12h.01" />
              <path d="M16 12h.01" />
              <path d="M7 16h10" />
            </svg>
            Shortcuts
          </Button>
        )}
      </div>

      {/* Timeline visualization */}
      <div className="space-y-3">
        <div className="bg-background relative h-16 rounded">
          {/* Timeline track */}
          <div
            className="timeline-track absolute inset-0 flex cursor-pointer items-center px-2"
            onClick={videoEditor.handleTimelineClick}
          >
            <div className="bg-secondary/70 relative h-3 w-full rounded">
              {/* Selected region */}
              <div
                className="bg-primary/40 absolute h-full rounded"
                style={{
                  left: `${(videoEditor.startTime / videoEditor.duration) * 100}%`,
                  width: `${((videoEditor.endTime - videoEditor.startTime) / videoEditor.duration) * 100}%`,
                }}
              />
              {/* Current time indicator */}
              <div
                className="bg-foreground hover:bg-muted-foreground absolute z-20 cursor-ew-resize rounded transition-colors"
                style={{
                  left: `${(videoEditor.currentTime / videoEditor.duration) * 100}%`,
                  width: "3px",
                  height: "40px",
                  top: "-16px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={videoEditor.handlePlayheadDrag}
              />
              {/* Start marker */}
              <div
                className="absolute z-10 cursor-ew-resize rounded bg-green-500 transition-colors hover:bg-green-400"
                style={{
                  left: `${(videoEditor.startTime / videoEditor.duration) * 100}%`,
                  width: "8px",
                  height: "48px",
                  top: "-20px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={videoEditor.handleStartDrag}
              />
              {/* End marker */}
              <div
                className="absolute z-10 cursor-ew-resize rounded bg-red-500 transition-colors hover:bg-red-400"
                style={{
                  left: `${(videoEditor.endTime / videoEditor.duration) * 100}%`,
                  width: "8px",
                  height: "48px",
                  top: "-20px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={videoEditor.handleEndDrag}
              />
            </div>
          </div>
        </div>

        {/* Time display */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className="text-muted-foreground">
              Current: {formatTime(videoEditor.currentTime)}
            </span>
            <span className="text-muted-foreground">
              Duration: {formatTime(videoEditor.duration)}
            </span>
            <span className="text-primary font-medium">
              Clip: {formatTime(videoEditor.endTime - videoEditor.startTime)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
