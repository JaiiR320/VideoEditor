import { useState, useEffect, useCallback } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { VideoList } from "./VideoLibraryList";
import {
  SelectHomeFolder,
  GetHomeFolder,
  GetVideosFromHomeFolder,
  GetVideoServerURL,
  LoadVideoFromPath,
  OpenHomeFolder,
} from "wailsjs/go/backend/App";
import { EventsOn } from "wailsjs/runtime/runtime";
import { video } from "wailsjs/go/models";
import type { Video } from "@/types/video";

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
  const [videos, setVideos] = useState<video.File[]>([]);
  const [loading, setLoading] = useState(false);
  const [serverURL, setServerURL] = useState<string>("");

  const loadHomeFolder = useCallback(async () => {
    try {
      const folder = await GetHomeFolder();
      setHomeFolder(folder);

      // If folder is set, load videos automatically
      if (folder) {
        setLoading(true);
        const videoList = await GetVideosFromHomeFolder();
        setVideos(videoList || []);
        setLoading(false);
      }
    } catch (error) {
      console.error("Failed to load home folder:", error);
      setLoading(false);
    }
  }, []);

  const handleSelectFolder = useCallback(async () => {
    setLoading(true);

    try {
      // Add a timeout to detect if the call hangs
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("SelectHomeFolder timed out after 30s")),
          30000,
        ),
      );

      const folder = (await Promise.race([
        SelectHomeFolder(),
        timeoutPromise,
      ])) as string;

      if (folder) {
        setHomeFolder(folder);
        const videoList = await GetVideosFromHomeFolder();
        setVideos(videoList || []);
      }
    } catch (error) {
      console.error("❌ Failed to select folder:", error);
      alert(`Failed to select folder: ${error}`);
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
    GetVideoServerURL().then(setServerURL).catch(console.error);
  }, [loadHomeFolder]);

  // Listen for video folder changes from fsnotify
  useEffect(() => {
    const handleVideosUpdated = (updatedVideos: video.File[]) => {
      setVideos(updatedVideos || []);
    };

    // EventsOn returns a cleanup function
    const cleanup = EventsOn("videos:updated", handleVideosUpdated);

    return () => {
      cleanup();
    };
  }, []);

  return (
    <Drawer direction="left" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-border bg-card/95 h-full w-[400px] border-r backdrop-blur">
        <VideoList
          videos={videos}
          onVideoSelect={handleLoadVideo}
          homeFolder={homeFolder}
          onSelectFolder={handleSelectFolder}
          onOpenFolder={handleOpenFolder}
          loading={loading}
          serverURL={serverURL}
        />
      </DrawerContent>
    </Drawer>
  );
}
