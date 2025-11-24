interface TimelineProps {
  duration: number;
  currentTime: number;
  startTime: number;
  endTime: number;
  fileName: string;
  onTimelineClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  onStartDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  onEndDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  onPlayheadDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function Timeline({
  duration,
  currentTime,
  startTime,
  endTime,
  fileName,
  onTimelineClick,
  onStartDrag,
  onEndDrag,
  onPlayheadDrag,
}: TimelineProps) {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  if (duration === 0) {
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
            onClick={onTimelineClick}
          >
            <div className="relative w-full h-3 bg-slate-700 rounded">
              {/* Selected region */}
              <div
                className="absolute h-full bg-blue-500/50 rounded"
                style={{
                  left: `${(startTime / duration) * 100}%`,
                  width: `${((endTime - startTime) / duration) * 100}%`,
                }}
              />
              {/* Current time indicator */}
              <div
                className="absolute bg-white rounded cursor-ew-resize hover:bg-gray-200 transition-colors z-20"
                style={{
                  left: `${(currentTime / duration) * 100}%`,
                  width: "3px",
                  height: "40px",
                  top: "-16px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={onPlayheadDrag}
              />
              {/* Start marker */}
              <div
                className="absolute bg-green-500 rounded cursor-ew-resize hover:bg-green-400 transition-colors z-10"
                style={{
                  left: `${(startTime / duration) * 100}%`,
                  width: "8px",
                  height: "48px",
                  top: "-20px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={onStartDrag}
              />
              {/* End marker */}
              <div
                className="absolute bg-orange-500 rounded cursor-ew-resize hover:bg-orange-400 transition-colors z-10"
                style={{
                  left: `${(endTime / duration) * 100}%`,
                  width: "8px",
                  height: "48px",
                  top: "-20px",
                  transform: "translateX(-50%)",
                }}
                onMouseDown={onEndDrag}
              />
            </div>
          </div>
        </div>

        {/* Time display */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className="text-slate-400">Current: {formatTime(currentTime)}</span>
            <span className="text-slate-400">Duration: {formatTime(duration)}</span>
            <span className="text-blue-400 font-medium">
              Clip: {formatTime(endTime - startTime)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
