import { formatTime } from "@/lib/formatters";
import type { VideoEditor } from "../../hooks/useVideoEditor";

interface TimelineProps {
  fileName: string;
  videoEditor: VideoEditor;
}

export function Timeline({ fileName, videoEditor }: TimelineProps) {
  if (videoEditor.duration === 0) {
    return null;
  }

  return (
    <div className="p-4 bg-slate-800 border-t border-slate-700 space-y-4">
      <div className="text-lg font-medium">{fileName}</div>

      {/* Timeline visualization */}
      <div className="space-y-3">
        <div className="relative h-16 bg-slate-900 rounded">
          {/* Timeline track */}
          <div
            className="timeline-track absolute inset-0 flex items-center px-2 cursor-pointer"
            onClick={videoEditor.handleTimelineClick}
          >
            <div className="relative w-full h-3 bg-slate-700 rounded">
              {/* Selected region */}
              <div
                className="absolute h-full bg-blue-500/50 rounded"
                style={{
                  left: `${(videoEditor.startTime / videoEditor.duration) * 100}%`,
                  width: `${((videoEditor.endTime - videoEditor.startTime) / videoEditor.duration) * 100}%`,
                }}
              />
              {/* Current time indicator */}
              <div
                className="absolute bg-white rounded cursor-ew-resize hover:bg-gray-200 transition-colors z-20"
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
                className="absolute bg-green-500 rounded cursor-ew-resize hover:bg-green-400 transition-colors z-10"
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
                className="absolute bg-orange-500 rounded cursor-ew-resize hover:bg-orange-400 transition-colors z-10"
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
            <span className="text-slate-400">
              Current: {formatTime(videoEditor.currentTime)}
            </span>
            <span className="text-slate-400">
              Duration: {formatTime(videoEditor.duration)}
            </span>
            <span className="text-blue-400 font-medium">
              Clip: {formatTime(videoEditor.endTime - videoEditor.startTime)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
