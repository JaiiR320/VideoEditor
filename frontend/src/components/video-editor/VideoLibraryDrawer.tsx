import { useState, useEffect, useCallback } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { VideoList } from "./VideoList";
import {
  SelectHomeFolder,
  GetHomeFolder,
  GetVideosFromHomeFolder,
  LoadVideoFromPath,
} from "../../../wailsjs/go/main/App";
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
      if (folder) {
        loadVideos();
      }
    } catch (error) {
      console.error("Failed to load home folder:", error);
    }
  }, []);

  const loadVideos = async () => {
    try {
      const videoList = await GetVideosFromHomeFolder();
      setVideos(videoList || []);
    } catch (error) {
      console.error("Failed to load videos:", error);
    }
  };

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

  const handleLoadVideo = async (path: string) => {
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
  };

  useEffect(() => {
    loadHomeFolder();
  }, [loadHomeFolder]);

  return (
    <Drawer direction="left" open={open} onOpenChange={onOpenChange}>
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
  );
}
