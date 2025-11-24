import { useState } from "react";
import { main } from "../../../wailsjs/go/models";

type SortBy = "name" | "date" | "size";

interface VideoListProps {
  videos: main.VideoFile[];
  onVideoSelect: (path: string) => void;
  homeFolder: string;
  onSelectFolder: () => void;
  loading: boolean;
}

export function VideoList({
  videos,
  onVideoSelect,
  homeFolder,
  onSelectFolder,
  loading,
}: VideoListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("name");

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024)
      return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB";
  };

  // Filter videos by search query
  const filteredVideos = videos.filter((video) =>
    video.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Sort filtered videos
  const sortedVideos = [...filteredVideos].sort((a, b) => {
    switch (sortBy) {
      case "name":
        return a.name.localeCompare(b.name);
      case "date":
        return (
          new Date(b.modifiedTime).getTime() -
          new Date(a.modifiedTime).getTime()
        );
      case "size":
        return b.size - a.size;
      default:
        return 0;
    }
  });

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-700 space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Videos</h2>
          <p className="text-sm text-slate-400">{videos.length} files</p>
        </div>
        <div className="space-y-2">
          <div className="text-xs text-slate-400">
            {homeFolder ? (
              <span className="truncate block">Folder: {homeFolder}</span>
            ) : (
              <span>No home folder selected</span>
            )}
          </div>
          <button
            onClick={onSelectFolder}
            disabled={loading}
            className="w-full px-4 py-2 rounded-md text-sm font-medium bg-slate-700 text-white hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-slate-600"
          >
            {homeFolder ? "Change Folder" : "Select Home Folder"}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {videos.length === 0 ? (
          <div className="p-4 text-center text-slate-400">No videos found</div>
        ) : (
          <div className="divide-y divide-slate-700">
            {videos.map((video) => (
              <button
                key={video.path}
                onClick={() => onVideoSelect(video.path)}
                className="w-full p-3 text-left hover:bg-slate-700 transition-colors flex items-center gap-3"
              >
                <div className="shrink-0 w-24 h-16 bg-slate-900 rounded overflow-hidden">
                  <video
                    src={`http://127.0.0.1:9876/thumbnail/?path=${encodeURIComponent(video.path)}`}
                    className="w-full h-full object-cover"
                    preload="metadata"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate text-white">
                    {video.name}
                  </div>
                  <div className="text-sm text-slate-400 mt-1">
                    {formatFileSize(video.size)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
