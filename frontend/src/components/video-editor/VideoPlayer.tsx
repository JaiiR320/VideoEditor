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
      <div className="border-border bg-card/80 flex items-center justify-center gap-2 border-t p-3 backdrop-blur">
        <button
          type="button"
          onClick={videoEditor.handleSkipBackward}
          className="border-border bg-secondary hover:bg-secondary/80 flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
          title="Skip backward 10 seconds"
        >
          <SkipBack className="text-foreground h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={videoEditor.handlePlayPause}
          className="border-border bg-primary text-primary-foreground hover:bg-primary/90 flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
        >
          {videoEditor.isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="ml-0.5 h-5 w-5" />
          )}
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSkipForward}
          className="border-border bg-secondary hover:bg-secondary/80 flex h-10 w-10 items-center justify-center rounded-full border transition-colors"
          title="Skip forward 10 seconds"
        >
          <SkipForward className="text-foreground h-5 w-5" />
        </button>
        <div className="bg-border mx-2 h-6 w-px" />
        <button
          type="button"
          onClick={videoEditor.handleSetStartTime}
          className="border-border text-foreground flex h-10 items-center justify-center gap-2 rounded-full border bg-emerald-600 px-4 transition-colors hover:bg-emerald-500"
        >
          <Scissors className="h-4 w-4" />
          <span className="text-sm font-medium">Set Start</span>
        </button>
        <button
          type="button"
          onClick={videoEditor.handleSetEndTime}
          className="border-border text-foreground flex h-10 items-center justify-center gap-2 rounded-full border bg-amber-600 px-4 transition-colors hover:bg-amber-500"
        >
          <Scissors className="h-4 w-4" />
          <span className="text-sm font-medium">Set End</span>
        </button>
        <div className="bg-border mx-2 h-6 w-px" />
        <button
          type="button"
          onClick={onExport}
          className="border-border bg-primary text-primary-foreground hover:bg-primary/90 flex h-10 items-center justify-center gap-2 rounded-full border px-5 transition-colors"
        >
          <Download className="h-4 w-4" />
          <span className="text-sm font-medium">Export</span>
        </button>
      </div>
    </div>
  );
}
