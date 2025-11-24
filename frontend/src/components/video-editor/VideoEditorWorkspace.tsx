import { useState, useEffect, useRef } from "react";
import { VideoPlayer } from "./VideoPlayer";
import { Timeline } from "./Timeline";
import { ExportDialog } from "./ExportDialog";
import { useVideoEditor } from "../../hooks/useVideoEditor";
import { GetExportJobs } from "../../../wailsjs/go/main/App";
import type { Video } from "../../types/video";

interface VideoEditorWorkspaceProps {
  currentVideo: Video | null;
}

export function VideoEditorWorkspace({
  currentVideo,
}: VideoEditorWorkspaceProps) {
  const [showExportDialog, setShowExportDialog] = useState(false);
  const videoEditor = useVideoEditor();
  const prevVideoPathRef = useRef<string>("");

  // Handle spacebar for play/pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle spacebar if we have a video loaded and not typing in an input
      if (
        e.code === "Space" &&
        currentVideo &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        videoEditor.handlePlayPause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentVideo, videoEditor.handlePlayPause]);

  // Reset trim points when video changes (track by path, not object reference)
  useEffect(() => {
    const currentPath = currentVideo?.path || "";
    if (currentPath && currentPath !== prevVideoPathRef.current) {
      prevVideoPathRef.current = currentPath;
      videoEditor.resetTrimPoints();
    }
  }, [currentVideo?.path, videoEditor.resetTrimPoints]);

  const handleExportComplete = async () => {
    // Trigger export jobs refresh (could emit event or use context)
    try {
      await GetExportJobs();
    } catch (error) {
      console.error("Failed to refresh export jobs:", error);
    }
  };

  if (!currentVideo) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-400">
        <div className="text-center">
          <p className="text-lg">No video loaded</p>
          <p className="text-sm mt-2">Select a video from the sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 flex flex-col">
        <VideoPlayer
          video={currentVideo}
          isPlaying={videoEditor.isPlaying}
          onPlayPause={videoEditor.handlePlayPause}
          onStop={videoEditor.handleStop}
          onSetStart={videoEditor.handleSetStartTime}
          onSetEnd={videoEditor.handleSetEndTime}
          onExport={() => setShowExportDialog(true)}
          onVideoLoaded={videoEditor.handleVideoLoaded}
          onTimeUpdate={videoEditor.handleTimeUpdate}
          canExport={
            !!currentVideo && videoEditor.startTime < videoEditor.endTime
          }
        />

        <Timeline
          duration={videoEditor.duration}
          currentTime={videoEditor.currentTime}
          startTime={videoEditor.startTime}
          endTime={videoEditor.endTime}
          fileName={currentVideo.fileName}
          onTimelineClick={videoEditor.handleTimelineClick}
          onStartDrag={videoEditor.handleStartDrag}
          onEndDrag={videoEditor.handleEndDrag}
          onPlayheadDrag={videoEditor.handlePlayheadDrag}
        />
      </div>

      <ExportDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        currentVideoFileName={currentVideo.fileName}
        currentVideoPath={currentVideo.path}
        startTime={videoEditor.startTime}
        endTime={videoEditor.endTime}
        onExportComplete={handleExportComplete}
      />
    </>
  );
}
