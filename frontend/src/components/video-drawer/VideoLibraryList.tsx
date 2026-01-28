import { video } from "../../../wailsjs/go/models";
import { formatFileSize } from "@/lib/formatters";
import { FolderOpen } from "lucide-react";

interface VideoListProps {
  videos: video.File[];
  onVideoSelect: (path: string) => void;
  homeFolder: string;
  onSelectFolder: () => void;
  onOpenFolder: () => void;
  loading: boolean;
  serverURL: string;
}

export function VideoList({
  videos,
  onVideoSelect,
  homeFolder,
  onSelectFolder,
  onOpenFolder,
  loading,
  serverURL,
}: VideoListProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-border bg-card space-y-3 border-b p-4">
        <div>
          <h2 className="text-foreground text-lg font-semibold">Videos</h2>
          <p className="text-muted-foreground text-sm">{videos.length} files</p>
        </div>
        <div className="space-y-2">
          <div className="text-muted-foreground text-xs">
            {homeFolder ? (
              <span className="block truncate">Folder: {homeFolder}</span>
            ) : (
              <span>No home folder selected</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onSelectFolder}
              disabled={loading}
              className="border-border bg-secondary text-foreground hover:bg-secondary/80 flex-1 rounded-md border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {homeFolder ? "Change Folder" : "Select Home Folder"}
            </button>
            {homeFolder && (
              <button
                onClick={onOpenFolder}
                disabled={loading}
                className="border-border bg-secondary text-foreground hover:bg-secondary/80 rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                title="Open folder in file manager"
              >
                <FolderOpen className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {videos.length === 0 ? (
          <div className="text-muted-foreground p-4 text-center">
            No videos found
          </div>
        ) : (
          <div className="divide-border divide-y">
            {videos.map((video) => (
              <button
                key={video.path}
                onClick={() => onVideoSelect(video.path)}
                className="bg-card hover:bg-secondary/60 flex w-full items-center gap-3 p-3 text-left transition-colors"
              >
                <div className="border-border bg-background h-16 w-24 shrink-0 overflow-hidden rounded border">
                  <img
                    src={`${serverURL}/thumbnail/?path=${encodeURIComponent(video.path)}`}
                    alt={video.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-foreground truncate font-medium">
                    {video.name}
                  </div>
                  <div className="text-muted-foreground mt-1 text-sm">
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
