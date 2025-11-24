import { useState, useMemo, useEffect } from "react";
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
import { SelectExportFolder, StartExport } from "../../../wailsjs/go/main/App";
import { formatTime } from "@/lib/formatters";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentVideoFileName: string | null;
  currentVideoPath: string | null;
  startTime: number;
  endTime: number;
  onExportComplete?: () => void;
}

export function ExportDialog({
  open,
  onOpenChange,
  currentVideoFileName,
  currentVideoPath,
  startTime,
  endTime,
  onExportComplete,
}: ExportDialogProps) {
  // Derive default export name from video filename
  const defaultExportName = useMemo(() => {
    if (!currentVideoFileName) return "";
    const nameWithoutExt = currentVideoFileName.replace(/\.[^/.]+$/, "");
    return `${nameWithoutExt}_clip`;
  }, [currentVideoFileName]);

  // Internal state - initialize with defaults
  // These will reset when the component unmounts/remounts (dialog closes/opens)
  const [exportPath, setExportPath] = useState("");
  const [exportName, setExportName] = useState(() => defaultExportName);
  const [targetSize, setTargetSize] = useState("25");
  const [preset, setPreset] = useState<
    "discord-free" | "discord-nitro" | "custom"
  >("discord-nitro");

  // Reset export name when video changes while dialog is open
  useEffect(() => {
    if (open && defaultExportName && exportName !== defaultExportName) {
      // Only update if dialog just opened or video changed
      setExportName(defaultExportName);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultExportName]);
  const handleSelectExportPath = async () => {
    try {
      const path = await SelectExportFolder();
      if (path) {
        setExportPath(path);
      }
    } catch (error) {
      console.error("Failed to select export path:", error);
    }
  };

  const handlePresetChange = (
    newPreset: "discord-free" | "discord-nitro" | "custom",
  ) => {
    setPreset(newPreset);
    if (newPreset === "discord-free") {
      setTargetSize("8");
    } else if (newPreset === "discord-nitro") {
      setTargetSize("25");
    }
  };

  const handleExport = async () => {
    if (!currentVideoPath) return;

    try {
      const targetSizeMB = parseInt(targetSize);

      await StartExport(
        currentVideoPath,
        exportPath,
        exportName,
        startTime,
        endTime,
        targetSizeMB,
      );

      // Close dialog
      onOpenChange(false);

      // Notify parent that export started (optional callback for refreshing export jobs)
      if (onExportComplete) {
        onExportComplete();
      }
    } catch (error) {
      console.error("Failed to start export:", error);
    }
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
                onChange={(e) => setExportPath(e.target.value)}
                placeholder="Select export folder..."
                className="flex-1"
              />
              <button
                type="button"
                onClick={handleSelectExportPath}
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
                onChange={(e) => setExportName(e.target.value)}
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
                onClick={() => handlePresetChange("discord-free")}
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
                onClick={() => handlePresetChange("discord-nitro")}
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
                onClick={() => handlePresetChange("custom")}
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
              onChange={(e) => setTargetSize(e.target.value)}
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
            onClick={handleExport}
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
