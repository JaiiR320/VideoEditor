import { useState, useEffect, useRef } from "react";
import { VideoPlayer } from "./VideoPlayer";
import { Timeline } from "./Timeline";
import { ExportDialog } from "./ExportDialog";
import { KeyboardShortcutsDialog } from "./KeyboardShortcutsDialog";
import { useVideoEditor } from "@/hooks/useVideoEditor";
import { useVideo } from "@/hooks/useVideo";

export function VideoEditorWorkspace() {
  const { currentVideo } = useVideo();
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showShortcutsDialog, setShowShortcutsDialog] = useState(false);
  const videoEditor = useVideoEditor();
  const prevVideoPathRef = useRef<string>("");

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle keyboard shortcuts if we have a video loaded and not typing in an input
      if (
        !currentVideo ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Ctrl/Cmd + S - Open export dialog (always available)
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyS") {
        e.preventDefault();
        setShowExportDialog(true);
        return;
      }

      // ? - Show shortcuts (always available)
      if (e.key === "?" && !showExportDialog) {
        e.preventDefault();
        setShowShortcutsDialog(true);
        return;
      }

      // Disable other shortcuts when dialogs are open
      if (showExportDialog || showShortcutsDialog) {
        return;
      }

      // Spacebar for play/pause
      if (e.code === "Space") {
        e.preventDefault();
        videoEditor.handlePlayPause();
      }

      // Arrow keys for skipping
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        videoEditor.handleSkipBackward();
      }

      if (e.code === "ArrowRight") {
        e.preventDefault();
        videoEditor.handleSkipForward();
      }

      // I - Set In point (start marker)
      if (e.code === "KeyI") {
        e.preventDefault();
        videoEditor.handleSetStartTime();
      }

      // O - Set Out point (end marker)
      if (e.code === "KeyO") {
        e.preventDefault();
        videoEditor.handleSetEndTime();
      }

      // X - Clear markers
      if (e.code === "KeyX") {
        e.preventDefault();
        videoEditor.handleClearMarkers();
      }

      // Home - Jump to start
      if (e.code === "Home") {
        e.preventDefault();
        videoEditor.handleJumpToStart();
      }

      // End - Jump to end
      if (e.code === "End") {
        e.preventDefault();
        videoEditor.handleJumpToEnd();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentVideo, videoEditor, showExportDialog, showShortcutsDialog]);

  // Reset trim points when video changes (track by path)
  useEffect(() => {
    const currentPath = currentVideo?.path || "";
    if (currentPath && currentPath !== prevVideoPathRef.current) {
      prevVideoPathRef.current = currentPath;
      videoEditor.resetTrimPoints();
    }
  }, [currentVideo?.path, videoEditor.resetTrimPoints, videoEditor]);

  if (!currentVideo) {
    return (
      <div className="text-muted-foreground flex flex-1 items-center justify-center">
        <div className="text-center">
          <p className="text-lg">No video loaded</p>
          <p className="mt-2 text-sm">Select a video from the sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-1 flex-col">
        <VideoPlayer
          video={currentVideo}
          onExport={() => setShowExportDialog(true)}
          videoEditor={videoEditor}
        />

        <Timeline
          fileName={currentVideo.fileName}
          videoEditor={videoEditor}
          onShowShortcuts={() => setShowShortcutsDialog(true)}
        />
      </div>

      <ExportDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        currentVideoFileName={currentVideo.fileName}
        currentVideoPath={currentVideo.path}
        startTime={videoEditor.startTime}
        endTime={videoEditor.endTime}
      />

      <KeyboardShortcutsDialog
        open={showShortcutsDialog}
        onOpenChange={setShowShortcutsDialog}
      />
    </>
  );
}
