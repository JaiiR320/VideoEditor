import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exportPath: string;
  exportName: string;
  targetSize: string;
  preset: "discord-free" | "discord-nitro" | "custom";
  startTime: number;
  endTime: number;
  onExportPathChange: (path: string) => void;
  onExportNameChange: (name: string) => void;
  onTargetSizeChange: (size: string) => void;
  onPresetChange: (preset: "discord-free" | "discord-nitro" | "custom") => void;
  onSelectExportPath: () => void;
  onExport: () => void;
}

export function ExportDialog({
  open,
  onOpenChange,
  exportPath,
  exportName,
  targetSize,
  preset,
  startTime,
  endTime,
  onExportPathChange,
  onExportNameChange,
  onTargetSizeChange,
  onPresetChange,
  onSelectExportPath,
  onExport,
}: ExportDialogProps) {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] bg-slate-800 text-white border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white">Export Video Clip</DialogTitle>
          <DialogDescription className="text-slate-400">
            Configure export settings for your clip (
            {formatTime(endTime - startTime)} duration)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Export Location */}
          <div className="space-y-2">
            <Label htmlFor="export-path">Save Location</Label>
            <div className="flex gap-2">
              <Input
                id="export-path"
                value={exportPath}
                onChange={(e) => onExportPathChange(e.target.value)}
                placeholder="Select export folder..."
                className="flex-1"
              />
              <button
                type="button"
                onClick={onSelectExportPath}
                className="px-4 py-2 rounded-md text-sm font-medium bg-slate-700 text-white hover:bg-slate-600 border border-slate-600 transition-colors"
              >
                Browse
              </button>
            </div>
          </div>

          {/* File Name */}
          <div className="space-y-2">
            <Label htmlFor="export-name">File Name</Label>
            <div className="flex gap-2 items-center">
              <Input
                id="export-name"
                value={exportName}
                onChange={(e) => onExportNameChange(e.target.value)}
                placeholder="clip_name"
                className="flex-1"
              />
              <span className="text-sm text-slate-400">.mp4</span>
            </div>
          </div>

          {/* Preset Selection */}
          <div className="space-y-2">
            <Label>Compression Preset</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onPresetChange("discord-free")}
                className={`w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  preset === "discord-free"
                    ? "bg-blue-600 text-white hover:bg-blue-500"
                    : "bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
                }`}
              >
                Discord Free
                <br />
                <span className="text-xs opacity-80">8 MB</span>
              </button>
              <button
                type="button"
                onClick={() => onPresetChange("discord-nitro")}
                className={`w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  preset === "discord-nitro"
                    ? "bg-blue-600 text-white hover:bg-blue-500"
                    : "bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
                }`}
              >
                Discord Nitro
                <br />
                <span className="text-xs opacity-80">25 MB</span>
              </button>
              <button
                type="button"
                onClick={() => onPresetChange("custom")}
                className={`w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  preset === "custom"
                    ? "bg-blue-600 text-white hover:bg-blue-500"
                    : "bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          {/* Target Size */}
          <div className="space-y-2">
            <Label htmlFor="target-size">
              Target File Size (MB)
              {preset !== "custom" && (
                <span className="text-xs text-slate-400 ml-2">
                  (set by preset)
                </span>
              )}
            </Label>
            <Input
              id="target-size"
              type="number"
              value={targetSize}
              onChange={(e) => onTargetSizeChange(e.target.value)}
              min="1"
              max="500"
              disabled={preset !== "custom"}
              className="[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>

          {/* Clip Info */}
          <div className="bg-slate-900 p-3 rounded text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Start Time:</span>
              <span className="font-medium text-white">
                {formatTime(startTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">End Time:</span>
              <span className="font-medium text-white">
                {formatTime(endTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Duration:</span>
              <span className="font-medium text-white">
                {formatTime(endTime - startTime)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-md text-sm font-medium bg-slate-700 text-white hover:bg-slate-600 border border-slate-600 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={!exportPath || !exportName}
            className="px-4 py-2 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-500 disabled:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Export
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
