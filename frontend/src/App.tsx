import { useState, useEffect, useCallback } from "react";
import {
  SelectHomeFolder,
  SelectExportFolder,
  GetHomeFolder,
  GetVideosFromHomeFolder,
  LoadVideoFromPath,
  StartExport,
  GetExportJobs,
} from "../wailsjs/go/main/App";
import { main } from "../wailsjs/go/models";
import { Header } from "./components/video-editor/Header";
import { VideoList } from "./components/video-editor/VideoList";
import { VideoPlayer } from "./components/video-editor/VideoPlayer";
import { Timeline } from "./components/video-editor/Timeline";
import { ExportDialog } from "./components/video-editor/ExportDialog";
import { ExportJobsPanel } from "./components/video-editor/ExportJobsPanel";
import { WelcomeScreen } from "./components/video-editor/WelcomeScreen";
import { Drawer, DrawerContent } from "./components/ui/drawer";
import { useVideoEditor } from "./hooks/useVideoEditor";

export default function App() {
  const [homeFolder, setHomeFolder] = useState<string>("");
  const [videos, setVideos] = useState<main.VideoFile[]>([]);
  const [currentVideo, setCurrentVideo] = useState<main.VideoFileData | null>(
    null,
  );
  const [currentVideoPath, setCurrentVideoPath] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [exportJobs, setExportJobs] = useState<main.ExportJob[]>([]);
  const [videoListOpen, setVideoListOpen] = useState(false);
  const [exportJobsOpen, setExportJobsOpen] = useState(false);

  // Video editor hook
  const videoEditor = useVideoEditor();

  // Export dialog state
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportPath, setExportPath] = useState("");
  const [exportName, setExportName] = useState("");
  const [targetSize, setTargetSize] = useState("25");
  const [preset, setPreset] = useState<
    "discord-free" | "discord-nitro" | "custom"
  >("discord-nitro");

  const loadHomeFolder = useCallback(async () => {
    try {
      const folder = await GetHomeFolder();
      setHomeFolder(folder);
      if (folder) {
        loadVideos();
      }
    } catch (error) {
      console.error("Failed to load home folder:", error);
    }
  }, []);

  useEffect(() => {
    loadHomeFolder();
    loadExportJobs();

    // Poll for export job updates every 2 seconds
    const interval = setInterval(() => {
      loadExportJobs();
    }, 2000);

    return () => clearInterval(interval);
  }, [loadHomeFolder]);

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
  }, [currentVideo, videoEditor]);

  const handleSelectFolder = async () => {
    try {
      setLoading(true);
      const folder = await SelectHomeFolder();
      if (folder) {
        setHomeFolder(folder);
        loadVideos();
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadVideos = async () => {
    try {
      const videoList = await GetVideosFromHomeFolder();
      setVideos(videoList || []);
    } catch (error) {
      console.error("Failed to load videos:", error);
    }
  };

  const loadExportJobs = async () => {
    try {
      const jobs = await GetExportJobs();
      setExportJobs(jobs || []);
    } catch (error) {
      console.error("Failed to load export jobs:", error);
    }
  };

  const handleLoadVideo = async (path: string) => {
    try {
      const videoData = await LoadVideoFromPath(path);
      setCurrentVideo(videoData);
      setCurrentVideoPath(path);
      videoEditor.resetTrimPoints();

      // Set default export name based on video filename
      const nameWithoutExt = videoData.fileName.replace(/\.[^/.]+$/, "");
      setExportName(`${nameWithoutExt}_clip`);
    } catch (error) {
      console.error("Failed to load video:", error);
    }
  };

  const handleOpenExportDialog = () => {
    if (homeFolder) {
      setExportPath(homeFolder);
    }
    setShowExportDialog(true);
  };

  const handleSelectExportPath = async () => {
    try {
      const path = await SelectExportFolder();
      if (path) {
        setExportPath(path);
      }
    } catch (error) {
      console.error("Failed to select export path:", error);
    }
  };

  const handlePresetChange = (
    newPreset: "discord-free" | "discord-nitro" | "custom",
  ) => {
    setPreset(newPreset);
    if (newPreset === "discord-free") {
      setTargetSize("8");
    } else if (newPreset === "discord-nitro") {
      setTargetSize("25");
    }
  };

  const handleExport = async () => {
    if (!currentVideo || !currentVideoPath) return;

    try {
      const targetSizeMB = parseInt(targetSize);

      await StartExport(
        currentVideoPath,
        exportPath,
        exportName,
        videoEditor.startTime,
        videoEditor.endTime,
        targetSizeMB,
      );

      setShowExportDialog(false);

      // Refresh export jobs immediately
      loadExportJobs();
    } catch (error) {
      console.error("Failed to start export:", error);
    }
  };

  // Show welcome screen if no home folder is set
  if (!homeFolder) {
    return (
      <div className="w-full h-screen bg-slate-900 text-white flex flex-col">
        <WelcomeScreen onSelectFolder={handleSelectFolder} loading={loading} />
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-slate-900 text-white flex flex-col">
      <Header
        videoDrawerTrigger={
          <button
            onClick={() => setVideoListOpen(true)}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
              />
            </svg>
          </button>
        }
        exportJobsDrawerTrigger={
          <button
            onClick={() => setExportJobsOpen(true)}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </button>
        }
      />

      <Drawer
        direction="left"
        open={videoListOpen}
        onOpenChange={setVideoListOpen}
      >
        <DrawerContent className="h-full w-[400px] bg-slate-800 border-r border-slate-700">
          <VideoList
            videos={videos}
            onVideoSelect={handleLoadVideo}
            homeFolder={homeFolder}
            onSelectFolder={handleSelectFolder}
            loading={loading}
          />
        </DrawerContent>
      </Drawer>

      <Drawer
        direction="right"
        open={exportJobsOpen}
        onOpenChange={setExportJobsOpen}
      >
        <DrawerContent className="h-full w-[400px] ml-auto bg-slate-800 border-l border-slate-700">
          <ExportJobsPanel jobs={exportJobs} />
        </DrawerContent>
      </Drawer>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col bg-slate-900">
          {currentVideo ? (
            <div className="flex-1 flex flex-col">
              <VideoPlayer
                video={currentVideo}
                isPlaying={videoEditor.isPlaying}
                onPlayPause={videoEditor.handlePlayPause}
                onStop={videoEditor.handleStop}
                onSetStart={videoEditor.handleSetStartTime}
                onSetEnd={videoEditor.handleSetEndTime}
                onExport={handleOpenExportDialog}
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
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <p className="text-lg">No video loaded</p>
                <p className="text-sm mt-2">Select a video from the sidebar</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <ExportDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        exportPath={exportPath}
        exportName={exportName}
        targetSize={targetSize}
        preset={preset}
        startTime={videoEditor.startTime}
        endTime={videoEditor.endTime}
        onExportPathChange={setExportPath}
        onExportNameChange={setExportName}
        onTargetSizeChange={setTargetSize}
        onPresetChange={handlePresetChange}
        onSelectExportPath={handleSelectExportPath}
        onExport={handleExport}
      />
    </div>
  );
}
