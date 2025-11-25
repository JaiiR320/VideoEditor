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
  handleStop: () => void;
  handleSetStartTime: () => void;
  handleSetEndTime: () => void;
  handleSeekToStart: () => void;
  handleSeekToEnd: () => void;
  handleSkipForward: () => void;
  handleSkipBackward: () => void;
  handleTimelineClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleStartDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleEndDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
  handlePlayheadDrag: (e: React.MouseEvent<HTMLDivElement>) => void;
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

  const handleStop = () => {
    if (!videoRef.current) return;
    videoRef.current.pause();
    videoRef.current.currentTime = startTime;
    setIsPlaying(false);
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

  const handleSeekToStart = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = startTime;
    }
  };

  const handleSeekToEnd = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = endTime;
    }
  };

  const handleSkipForward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(
        videoRef.current.currentTime + 10,
        duration,
      );
    }
  };

  const handleSkipBackward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(
        videoRef.current.currentTime - 10,
        0,
      );
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const newTime = percentage * duration;

    videoRef.current.currentTime = newTime;
  };

  const handleStartDrag = (e: React.MouseEvent<HTMLDivElement>) => {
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
      const newStartTime = percentage * duration;

      if (newStartTime < endTime) {
        setStartTime(newStartTime);
        videoRef.current.currentTime = newStartTime;
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleEndDrag = (e: React.MouseEvent<HTMLDivElement>) => {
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
      const newEndTime = percentage * duration;

      if (newEndTime > startTime) {
        setEndTime(newEndTime);
        videoRef.current.currentTime = newEndTime;
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handlePlayheadDrag = (e: React.MouseEvent<HTMLDivElement>) => {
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

      videoRef.current.currentTime = newTime;
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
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
    handleStop,
    handleSetStartTime,
    handleSetEndTime,
    handleSeekToStart,
    handleSeekToEnd,
    handleSkipForward,
    handleSkipBackward,
    handleTimelineClick,
    handleStartDrag,
    handleEndDrag,
    handlePlayheadDrag,
    resetTrimPoints,
  };
}
