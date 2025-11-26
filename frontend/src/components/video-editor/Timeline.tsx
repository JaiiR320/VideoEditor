import { formatTime } from "@/lib/formatters";
import type { VideoEditor } from "@/hooks/useVideoEditor";

interface TimelineProps {
  fileName: string;
  videoEditor: VideoEditor;
}

export function Timeline({ fileName, videoEditor }: TimelineProps) {
  if (videoEditor.duration === 0) {
    return null;
  }

  return (
    <div className="border-border bg-card space-y-4 border-t p-4">
      <div className="text-foreground text-lg font-medium">{fileName}</div>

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
                className="absolute z-10 cursor-ew-resize rounded bg-emerald-500 transition-colors hover:bg-emerald-400"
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
                className="absolute z-10 cursor-ew-resize rounded bg-amber-500 transition-colors hover:bg-amber-400"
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
