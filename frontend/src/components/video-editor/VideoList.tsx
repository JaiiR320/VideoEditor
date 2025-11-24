import { memo } from "react";
import { main } from "../../../wailsjs/go/models";
import { formatFileSize } from "@/lib/formatters";

interface VideoListProps {
  videos: main.VideoFile[];
  onVideoSelect: (path: string) => void;
  homeFolder: string;
  onSelectFolder: () => void;
  loading: boolean;
}

const VideoListComponent = ({
  videos,
  onVideoSelect,
  homeFolder,
  onSelectFolder,
  loading,
}: VideoListProps) => {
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
                  <img
                    src={`http://127.0.0.1:9876/thumbnail/?path=${encodeURIComponent(video.path)}`}
                    alt={video.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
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
};

// Memoize the component to prevent unnecessary re-renders
export const VideoList = memo(VideoListComponent);
