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
  videoEditor: VideoEditor;
}

export function VideoPlayer({
  video,
  onExport,
  videoEditor,
}: VideoPlayerProps) {
  return (
    <div className="flex flex-1 flex-col bg-black opacity-100">
      {/* Video */}
      <div className="flex flex-1 items-center justify-center">
        <video
          key={video.fileName}
          src={video.url}
          className="max-h-full max-w-full opacity-100"
          onLoadedMetadata={videoEditor.handleVideoLoaded}
          onTimeUpdate={videoEditor.handleTimeUpdate}
        >
          Your browser does not support the video tag.
        </video>
      </div>

      {/* Video Player Controls */}
      <div className="flex items-center justify-center gap-2 bg-slate-900/50 p-3">
        <button
          type="button"
          onClick={videoEditor.handleSkipBackward}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 transition-colors hover:bg-slate-600"
          title="Skip backward 10 seconds"
        >
          <SkipBack className="h-5 w-5 text-white" />
        </button>
        <button
          type="button"
          onClick={videoEditor.handlePlayPause}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 transition-colors hover:bg-slate-600"
        >
          {videoEditor.isPlaying ? (
            <Pause className="h-5 w-5 text-white" />
          ) : (
            <Play className="ml-0.5 h-5 w-5 text-white" />
          )}
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSkipForward}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 transition-colors hover:bg-slate-600"
          title="Skip forward 10 seconds"
        >
          <SkipForward className="h-5 w-5 text-white" />
        </button>
        <div className="mx-2 h-6 w-px bg-slate-600" />
        <button
          type="button"
          onClick={videoEditor.handleSetStartTime}
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-green-600 px-4 transition-colors hover:bg-green-500"
        >
          <Scissors className="h-4 w-4 text-white" />
          <span className="text-sm font-medium text-white">Set Start</span>
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSetEndTime}
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-orange-600 px-4 transition-colors hover:bg-orange-500"
        >
          <Scissors className="h-4 w-4 text-white" />
          <span className="text-sm font-medium text-white">Set End</span>
        </button>
        <div className="mx-2 h-6 w-px bg-slate-600" />
        <button
          type="button"
          onClick={onExport}
          className="flex h-10 items-center justify-center gap-2 rounded-full bg-blue-600 px-5 transition-colors hover:bg-blue-500"
        >
          <Download className="h-4 w-4 text-white" />
          <span className="text-sm font-medium text-white">Export</span>
        </button>
      </div>
    </div>
  );
}
