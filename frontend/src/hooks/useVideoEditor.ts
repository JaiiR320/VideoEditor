import { useState, useRef } from "react";

export type VideoEditor = {
  duration: number;
  currentTime: number;
  startTime: number;
  endTime: number;
  isPlaying: boolean;
  handleVideoLoaded: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  handleTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  handlePlayPause: () => void;
  handleSetStartTime: () => void;
  handleSetEndTime: () => void;
  handleSkipForward: () => void;
  handleSkipBackward: () => void;
  handleTimelineClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleStartDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleEndDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  handlePlayheadDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleJumpToStart: () => void;
  handleJumpToEnd: () => void;
  handleClearMarkers: () => void;
  resetTrimPoints: () => void;
};

export function useVideoEditor(): VideoEditor {
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleVideoLoaded = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setDuration(video.duration);
    setEndTime(video.duration);
    videoRef.current = video;
  };

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setCurrentTime(video.currentTime);
  };

  const handlePlayPause = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSetStartTime = () => {
    if (videoRef.current) {
      setStartTime(videoRef.current.currentTime);
      if (endTime <= videoRef.current.currentTime) {
        setEndTime(duration);
      }
    }
  };

  const handleSetEndTime = () => {
    if (videoRef.current) {
      setEndTime(videoRef.current.currentTime);
      if (startTime >= videoRef.current.currentTime) {
        setStartTime(0);
      }
    }
  };

  const handleSkipForward = () => {
    if (videoRef.current) {
      const newTime = Math.min(
        videoRef.current.currentTime + 10,
        duration,
      );
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleSkipBackward = () => {
    if (videoRef.current) {
      const newTime = Math.max(
        videoRef.current.currentTime - 10,
        0,
      );
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const newTime = percentage * duration;

    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime); // Update state immediately for smooth visual feedback
  };

  // Factory function to create drag handlers with shared logic
  const createDragHandler =
    (dragType: "start" | "end" | "playhead") =>
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      if (!videoRef.current) return;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const timeline = (moveEvent.target as HTMLElement).closest(
          ".timeline-track",
        );
        if (!timeline || !videoRef.current) return;

        const rect = timeline.getBoundingClientRect();
        const moveX = moveEvent.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, moveX / rect.width));
        const newTime = percentage * duration;

        // Handle different drag types
        switch (dragType) {
          case "start":
            if (newTime < endTime) {
              setStartTime(newTime);
              videoRef.current.currentTime = newTime;
            }
            break;
          case "end":
            if (newTime > startTime) {
              setEndTime(newTime);
              videoRef.current.currentTime = newTime;
            }
            break;
          case "playhead":
            videoRef.current.currentTime = newTime;
            setCurrentTime(newTime); // Update state immediately for smooth visual feedback
            break;
        }
      };

      const handleMouseUp = () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    };

  const handleStartDrag = createDragHandler("start");
  const handleEndDrag = createDragHandler("end");
  const handlePlayheadDrag = createDragHandler("playhead");

  const handleJumpToStart = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  };

  const handleJumpToEnd = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = duration;
      setCurrentTime(duration);
    }
  };

  const handleClearMarkers = () => {
    setStartTime(0);
    setEndTime(duration);
  };

  const resetTrimPoints = () => {
    setStartTime(0);
    setEndTime(0);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  };

  return {
    duration,
    currentTime,
    startTime,
    endTime,
    isPlaying,
    handleVideoLoaded,
    handleTimeUpdate,
    handlePlayPause,
    handleSetStartTime,
    handleSetEndTime,
    handleSkipForward,
    handleSkipBackward,
    handleTimelineClick,
    handleStartDrag,
    handleEndDrag,
    handlePlayheadDrag,
    handleJumpToStart,
    handleJumpToEnd,
    handleClearMarkers,
    resetTrimPoints,
  };
}
