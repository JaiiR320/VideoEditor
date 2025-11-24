import { useState, useEffect } from "react";
import { GetHomeFolder } from "../wailsjs/go/backend/App";
import { Header } from "./components/video-editor/Header";
import { VideoLibraryDrawer } from "./components/video-editor/VideoLibraryDrawer";
import { ExportJobsDrawer } from "./components/video-editor/ExportJobsDrawer";
import { VideoEditorWorkspace } from "./components/video-editor/VideoEditorWorkspace";
import { WelcomeScreen } from "./components/video-editor/WelcomeScreen";
import { FolderIcon, ClipboardIcon } from "./components/icons";
import { VideoProvider } from "./contexts/VideoContext";
import { useVideo } from "./hooks/useVideo";
import type { Video } from "./types/video";

function AppContent() {
  const [homeFolder, setHomeFolder] = useState<string>("");
  const [videoListOpen, setVideoListOpen] = useState(false);
  const [exportJobsOpen, setExportJobsOpen] = useState(false);
  const { setCurrentVideo } = useVideo();

  useEffect(() => {
    // Check for existing home folder on mount
    const loadHomeFolder = async () => {
      try {
        const folder = await GetHomeFolder();
        setHomeFolder(folder);
      } catch (error) {
        console.error("Failed to load home folder:", error);
      }
    };

    loadHomeFolder();
  }, []);

  const handleVideoSelect = (video: Video) => {
    setCurrentVideo(video);
  };

  const handleWelcomeComplete = async () => {
    // Reload home folder after welcome screen selects it
    try {
      const folder = await GetHomeFolder();
      setHomeFolder(folder);
    } catch (error) {
      console.error("Failed to load home folder:", error);
    }
  };

  // Show welcome screen if no home folder is set
  if (!homeFolder) {
    return (
      <div className="w-full h-screen bg-slate-900 text-white flex flex-col">
        <WelcomeScreen onComplete={handleWelcomeComplete} />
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
            <FolderIcon />
          </button>
        }
        exportJobsDrawerTrigger={
          <button
            onClick={() => setExportJobsOpen(true)}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
          >
            <ClipboardIcon />
          </button>
        }
      />

      <VideoLibraryDrawer
        open={videoListOpen}
        onOpenChange={setVideoListOpen}
        onVideoSelect={handleVideoSelect}
      />

      <ExportJobsDrawer
        open={exportJobsOpen}
        onOpenChange={setExportJobsOpen}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col bg-slate-900">
          <VideoEditorWorkspace />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <VideoProvider>
      <AppContent />
    </VideoProvider>
  );
}
