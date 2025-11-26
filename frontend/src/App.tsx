import { useState, useEffect } from "react";
import { GetHomeFolder } from "../wailsjs/go/backend/App";
import { Header } from "./components/Header";
import { VideoLibraryDrawer } from "./components/video-drawer/VideoLibraryDrawer";
import { ExportJobsDrawer } from "./components/jobs-drawer/ExportJobsDrawer";
import { VideoEditorWorkspace } from "./components/video-editor/VideoEditorWorkspace";
import { WelcomeScreen } from "./components/WelcomeScreen";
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
      <div className="bg-background text-foreground flex h-screen w-full flex-col">
        <WelcomeScreen onComplete={handleWelcomeComplete} />
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground flex h-screen w-full flex-col">
      <Header
        videoDrawerTrigger={
          <button
            onClick={() => setVideoListOpen(true)}
            className="border-border bg-secondary text-foreground hover:bg-secondary/80 rounded-lg border px-3 py-2 shadow-sm transition-colors"
          >
            <FolderIcon />
          </button>
        }
        exportJobsDrawerTrigger={
          <button
            onClick={() => setExportJobsOpen(true)}
            className="border-border bg-secondary text-foreground hover:bg-secondary/80 rounded-lg border px-3 py-2 shadow-sm transition-colors"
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
        <div className="bg-background flex flex-1 flex-col">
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
