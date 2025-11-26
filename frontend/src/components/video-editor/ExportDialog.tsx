import { useState, useEffect } from "react";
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
import {
  SelectExportFolder,
  StartExport,
  GetExportPreferences,
  SaveExportPreferences,
  GetExportFolder,
  GetHomeFolder,
} from "../../../wailsjs/go/backend/App";
import { formatTime } from "@/lib/formatters";

// Export preset configuration
const EXPORT_PRESETS = [
  { id: "10mb" as const, label: "10 MB" },
  { id: "25mb" as const, label: "25 MB" },
  { id: "custom" as const, label: "Custom" },
];

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentVideoFileName: string | null;
  currentVideoPath: string | null;
  startTime: number;
  endTime: number;
}

export function ExportDialog({
  open,
  onOpenChange,
  currentVideoFileName,
  currentVideoPath,
  startTime,
  endTime,
}: ExportDialogProps) {
  // Derive default export name from video filename
  const defaultExportName = currentVideoFileName
    ? currentVideoFileName.replace(/\.[^/.]+$/, "") + "_clip"
    : "";

  // State
  const [homeFolder, setHomeFolder] = useState("");
  const [exportPath, setExportPath] = useState("");
  const [exportName, setExportName] = useState("");
  const [targetSize, setTargetSize] = useState("10");
  const [preset, setPreset] = useState<"10mb" | "25mb" | "custom">("10mb");
  const targetSizeNumber = parseInt(targetSize);
  const customSizeInvalid =
    preset === "custom" &&
    (!targetSize || Number.isNaN(targetSizeNumber) || targetSizeNumber <= 0);

  // Use default name when dialog opens and user hasn't customized it
  const effectiveExportName = exportName || defaultExportName;

  // Load preferences and last export folder from backend on mount
  useEffect(() => {
    GetExportPreferences()
      .then((prefs) => {
        if (prefs) {
          setPreset(prefs.preset as "10mb" | "25mb" | "custom");
          setTargetSize(prefs.targetSize.toString());
        }
      })
      .catch((err) => console.error("Failed to load export preferences:", err));

    GetExportFolder()
      .then((folder) => {
        if (folder) {
          setExportPath(folder);
        }
      })
      .catch((err) => console.error("Failed to load export folder:", err));
    GetHomeFolder()
      .then((folder) => {
        if (folder) {
          setHomeFolder(folder);
          if (!exportPath) {
            setExportPath(folder);
          }
        }
      })
      .catch((err) => console.error("Failed to load home folder:", err));
  }, []);

  const handleOpenChange = (newOpen: boolean) => {
    // Reset custom name when dialog closes
    if (!newOpen) {
      setExportName("");
    }
    onOpenChange(newOpen);
  };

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

  const handlePresetChange = async (newPreset: "10mb" | "25mb" | "custom") => {
    setPreset(newPreset);

    let newSize = targetSize;
    if (newPreset === "10mb") {
      newSize = "10";
      setTargetSize("10");
    } else if (newPreset === "25mb") {
      newSize = "25";
      setTargetSize("25");
    }

    // Save to backend
    try {
      await SaveExportPreferences(newPreset, parseInt(newSize));
    } catch (err) {
      console.error("Failed to save export preferences:", err);
    }
  };

  const handleTargetSizeChange = async (newSize: string) => {
    setTargetSize(newSize);

    // Save to backend if custom preset
    if (preset === "custom") {
      try {
        await SaveExportPreferences(preset, parseInt(newSize));
      } catch (err) {
        console.error("Failed to save export preferences:", err);
      }
    }
  };

  const handleExport = async () => {
    if (!currentVideoPath) return;

    try {
      const targetSizeMB = parseInt(targetSize);
      const resolvedPath = exportPath || homeFolder;
      if (!resolvedPath || customSizeInvalid) {
        return;
      }

      await StartExport(
        currentVideoPath,
        resolvedPath,
        effectiveExportName,
        startTime,
        endTime,
        targetSizeMB,
      );

      // Close dialog
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to start export:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="border-slate-700 bg-slate-800 text-white sm:max-w-[500px]">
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
                placeholder={homeFolder || "Select export folder..."}
                className="flex-1"
              />
              <button
                type="button"
                onClick={handleSelectExportPath}
                className="rounded-md border border-slate-600 bg-slate-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-600"
              >
                Browse
              </button>
            </div>
          </div>

          {/* File Name */}
          <div className="space-y-2">
            <Label htmlFor="export-name">File Name</Label>
            <div className="flex items-center gap-2">
              <Input
                id="export-name"
                value={exportName}
                onChange={(e) => setExportName(e.target.value)}
                placeholder={defaultExportName || "clip_name"}
                className="flex-1"
              />
              <span className="text-sm text-slate-400">.mp4</span>
            </div>
          </div>

          {/* Preset Selection */}
          <div className="space-y-2">
            <Label>Compression Preset</Label>
            <div className="grid grid-cols-3 gap-2">
              {EXPORT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetChange(p.id)}
                  className={`w-full rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    preset === p.id
                      ? "bg-blue-600 text-white hover:bg-blue-500"
                      : "border border-slate-600 bg-slate-700 text-white hover:bg-slate-600"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Size */}
          <div className="space-y-2">
            <Label htmlFor="target-size">
              Target File Size (MB)
              {preset !== "custom" && (
                <span className="ml-2 text-xs text-slate-400">
                  (set by preset)
                </span>
              )}
            </Label>
            <Input
              id="target-size"
              type="number"
              value={targetSize}
              onChange={(e) => handleTargetSizeChange(e.target.value)}
              min="1"
              max="500"
              disabled={preset !== "custom"}
              className="[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            {customSizeInvalid && (
              <p className="text-xs text-red-400">
                Enter a custom size greater than 0.
              </p>
            )}
          </div>

          {/* Clip Info */}
          <div className="space-y-1 rounded bg-slate-900 p-3 text-sm">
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
            onClick={() => handleOpenChange(false)}
            className="rounded-md border border-slate-600 bg-slate-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={(!exportPath && !homeFolder) || customSizeInvalid}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:opacity-50"
          >
            Export
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
