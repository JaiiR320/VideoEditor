import { useState, useEffect, useCallback, useMemo } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { VideoList } from "./VideoList";
import {
  SelectHomeFolder,
  GetHomeFolder,
  GetVideosFromHomeFolder,
  LoadVideoFromPath,
  OpenHomeFolder,
} from "../../../wailsjs/go/main/App";
import { EventsOn } from "../../../wailsjs/runtime/runtime";
import { main } from "../../../wailsjs/go/models";
import type { Video } from "../../types/video";

interface VideoLibraryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVideoSelect: (video: Video) => void;
}

export function VideoLibraryDrawer({
  open,
  onOpenChange,
  onVideoSelect,
}: VideoLibraryDrawerProps) {
  const [homeFolder, setHomeFolder] = useState<string>("");
  const [videos, setVideos] = useState<main.VideoFile[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHomeFolder = useCallback(async () => {
    try {
      const folder = await GetHomeFolder();
      setHomeFolder(folder);
      // Don't auto-load videos - let user click refresh or select folder
    } catch (error) {
      console.error("Failed to load home folder:", error);
    }
  }, []);

  const handleSelectFolder = useCallback(async () => {
    try {
      setLoading(true);
      const folder = await SelectHomeFolder();
      if (folder) {
        setHomeFolder(folder);
        // Load videos from disk (will populate cache and start watching)
        const videoList = await GetVideosFromHomeFolder();
        setVideos(videoList || []);
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenFolder = useCallback(async () => {
    try {
      await OpenHomeFolder();
    } catch (error) {
      console.error("Failed to open folder:", error);
    }
  }, []);

  const handleLoadVideo = useCallback(
    async (path: string) => {
      try {
        const videoData = await LoadVideoFromPath(path);
        // Combine the video data with the path
        const video: Video = {
          ...videoData,
          path,
        };
        onVideoSelect(video);
      } catch (error) {
        console.error("Failed to load video:", error);
      }
    },
    [onVideoSelect],
  );

  useEffect(() => {
    loadHomeFolder();
  }, [loadHomeFolder]);

  // Auto-load videos when drawer opens (if home folder is set)
  useEffect(() => {
    if (open && homeFolder && videos.length === 0) {
      // Load videos from cache or disk
      GetVideosFromHomeFolder()
        .then((videoList) => setVideos(videoList || []))
        .catch((error) => console.error("Failed to load videos:", error));
    }
  }, [open, homeFolder, videos.length]);

  // Listen for video folder changes from fsnotify
  useEffect(() => {
    const handleVideosUpdated = (updatedVideos: main.VideoFile[]) => {
      console.log("📹 Video folder changed - updating list automatically");
      setVideos(updatedVideos || []);
    };

    // EventsOn returns a cleanup function
    const cleanup = EventsOn("videos:updated", handleVideosUpdated);

    return () => {
      cleanup();
    };
  }, []);

  // Memoize videos to prevent unnecessary re-renders
  const memoizedVideos = useMemo(() => videos, [videos]);

  return (
    <Drawer direction="left" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-full w-[400px] bg-slate-800 border-r border-slate-700">
        <VideoList
          videos={memoizedVideos}
          onVideoSelect={handleLoadVideo}
          homeFolder={homeFolder}
          onSelectFolder={handleSelectFolder}
          onOpenFolder={handleOpenFolder}
          loading={loading}
        />
      </DrawerContent>
    </Drawer>
  );
}
