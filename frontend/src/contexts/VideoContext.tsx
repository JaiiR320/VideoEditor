import { createContext, useState } from "react";
import type { ReactNode } from "react";
import type { Video } from "../types/video";

export interface VideoContextType {
  currentVideo: Video | null;
  setCurrentVideo: (video: Video | null) => void;
}

export const VideoContext = createContext<VideoContextType | undefined>(
  undefined,
);

export function VideoProvider({ children }: { children: ReactNode }) {
  const [currentVideo, setCurrentVideo] = useState<Video | null>(null);

  return (
    <VideoContext.Provider value={{ currentVideo, setCurrentVideo }}>
      {children}
    </VideoContext.Provider>
  );
}
