import {
  Play,
  Pause,
  Scissors,
  Download,
  SkipForward,
  SkipBack,
} from "lucide-react";
import { video } from "../../../wailsjs/go/models";
import type { VideoEditor } from "@/hooks/useVideoEditor";

interface VideoPlayerProps {
  video: video.FileData;
  onExport: () => void;
  canExport: boolean;
  videoEditor: VideoEditor;
}

export function VideoPlayer({
  video,
  onExport,
  canExport,
  videoEditor,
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
          onLoadedMetadata={videoEditor.handleVideoLoaded}
          onTimeUpdate={videoEditor.handleTimeUpdate}
        >
          Your browser does not support the video tag.
        </video>
      </div>

      {/* Video Player Controls */}
      <div className="flex items-center justify-center gap-2 p-3 bg-slate-900/50">
        <button
          type="button"
          onClick={videoEditor.handleSkipBackward}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors"
          title="Skip backward 10 seconds"
        >
          <SkipBack className="h-5 w-5 text-white" />
        </button>
        <button
          type="button"
          onClick={videoEditor.handlePlayPause}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors"
        >
          {videoEditor.isPlaying ? (
            <Pause className="h-5 w-5 text-white" />
          ) : (
            <Play className="h-5 w-5 text-white ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSkipForward}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors"
          title="Skip forward 10 seconds"
        >
          <SkipForward className="h-5 w-5 text-white" />
        </button>
        <div className="mx-2 h-6 w-px bg-slate-600" />
        <button
          type="button"
          onClick={videoEditor.handleSetStartTime}
          className="flex items-center justify-center gap-2 px-4 h-10 rounded-full bg-green-600 hover:bg-green-500 transition-colors"
        >
          <Scissors className="h-4 w-4 text-white" />
          <span className="text-white text-sm font-medium">Set Start</span>
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSetEndTime}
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
