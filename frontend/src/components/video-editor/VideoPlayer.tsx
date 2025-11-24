import { Play, Pause, Square, Scissors, Download } from "lucide-react";
import { main } from "../../../wailsjs/go/models";

interface VideoPlayerProps {
  video: main.VideoFileData;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStop: () => void;
  onSetStart: () => void;
  onSetEnd: () => void;
  onExport: () => void;
  onVideoLoaded: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  canExport: boolean;
}

export function VideoPlayer({
  video,
  isPlaying,
  onPlayPause,
  onStop,
  onSetStart,
  onSetEnd,
  onExport,
  onVideoLoaded,
  onTimeUpdate,
  canExport,
}: VideoPlayerProps) {
  return (
    <div
      className="flex-1 flex flex-col bg-black opacity-100"
      style={{ opacity: 1 }}
    >
      {/* Video */}
      <div className="flex-1 flex items-center justify-center">
        <video
          key={video.fileName}
          src={video.url}
          className="max-w-full max-h-full opacity-100"
          style={{ opacity: 1 }}
          onLoadedMetadata={onVideoLoaded}
          onTimeUpdate={onTimeUpdate}
        >
          Your browser does not support the video tag.
        </video>
      </div>

      {/* Video Player Controls */}
      <div className="flex items-center justify-center gap-2 p-3 bg-slate-900/50">
        <button
          type="button"
          onClick={onPlayPause}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 text-white" />
          ) : (
            <Play className="h-5 w-5 text-white ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onStop}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors"
        >
          <Square className="h-4 w-4 text-white" />
        </button>
        <div className="mx-2 h-6 w-px bg-slate-600" />
        <button
          type="button"
          onClick={onSetStart}
          className="flex items-center justify-center gap-2 px-4 h-10 rounded-full bg-green-600 hover:bg-green-500 transition-colors"
        >
          <Scissors className="h-4 w-4 text-white" />
          <span className="text-white text-sm font-medium">Set Start</span>
        </button>
        <button
          type="button"
          onClick={onSetEnd}
          className="flex items-center justify-center gap-2 px-4 h-10 rounded-full bg-orange-600 hover:bg-orange-500 transition-colors"
        >
          <Scissors className="h-4 w-4 text-white" />
          <span className="text-white text-sm font-medium">Set End</span>
        </button>
        <div className="mx-2 h-6 w-px bg-slate-600" />
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="flex items-center justify-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="h-4 w-4 text-white" />
          <span className="text-white text-sm font-medium">Export</span>
        </button>
      </div>
    </div>
  );
}
