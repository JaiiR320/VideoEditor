import { useState, useEffect, useMemo } from "react";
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
} from "wailsjs/go/backend/App";
import { formatTime } from "@/lib/formatters";

// Export preset configuration
const EXPORT_PRESETS = [
  { id: "10mb" as const, label: "10 MB" },
  { id: "25mb" as const, label: "25 MB" },
  { id: "nocompression" as const, label: "No Compression" },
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
  const [preset, setPreset] = useState<
    "10mb" | "25mb" | "nocompression" | "custom"
  >("10mb");

  // Memoized derived values
  const targetSizeNumber = useMemo(() => parseInt(targetSize), [targetSize]);

  const customSizeInvalid = useMemo(
    () =>
      preset === "custom" &&
      (!targetSize || Number.isNaN(targetSizeNumber) || targetSizeNumber <= 0),
    [preset, targetSize, targetSizeNumber],
  );

  const effectiveExportName = exportName || defaultExportName;

  // Load initial data on mount
  useEffect(() => {
    async function loadInitialData() {
      // Load preferences
      const prefs = await GetExportPreferences().catch(() => null);
      if (prefs) {
        // Handle -1 as no compression preset
        if (prefs.targetSize === -1) {
          setPreset("nocompression");
          setTargetSize("-1");
        } else {
          setPreset(prefs.preset as "10mb" | "25mb" | "nocompression" | "custom");
          setTargetSize(prefs.targetSize.toString());
        }
      }

      // Load folders and determine export path in one go
      const [exportFolder, homeFolder] = await Promise.all([
        GetExportFolder().catch(() => ""),
        GetHomeFolder().catch(() => ""),
      ]);

      setHomeFolder(homeFolder);
      setExportPath(exportFolder || homeFolder);
    }
    loadInitialData();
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

  const handlePresetChange = async (
    newPreset: "10mb" | "25mb" | "nocompression" | "custom",
  ) => {
    setPreset(newPreset);

    let newSize = targetSize;
    if (newPreset === "10mb") {
      newSize = "10";
      setTargetSize("10");
    } else if (newPreset === "25mb") {
      newSize = "25";
      setTargetSize("25");
    } else if (newPreset === "nocompression") {
      newSize = "-1";
      setTargetSize("-1");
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
      // Skip validation for no compression preset (targetSize === -1)
      if (!resolvedPath || (preset !== "nocompression" && customSizeInvalid)) {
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
      <DialogContent className="border-border bg-card text-foreground sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            Export Video Clip
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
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
                className="flex-1 bg-background"
              />
              <button
                type="button"
                onClick={handleSelectExportPath}
                className="border-border bg-secondary text-foreground hover:bg-secondary/80 rounded-md border px-4 py-2 text-sm font-medium transition-colors"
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
                className="flex-1 bg-background"
              />
              <span className="text-muted-foreground text-sm">.mp4</span>
            </div>
          </div>

          {/* Preset Selection */}
          <div className="space-y-2">
            <Label>Compression Preset</Label>
            <div className="grid grid-cols-2 gap-2">
              {EXPORT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetChange(p.id)}
                  className={`w-full rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    preset === p.id
                      ? "border-primary/40 bg-primary text-primary-foreground hover:bg-primary/90 border shadow-sm"
                      : "border-border bg-secondary text-foreground hover:bg-secondary/80 border"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Size */}
          {preset !== "nocompression" && (
            <div className="space-y-2">
              <Label htmlFor="target-size">
                Target File Size (MB)
                {preset !== "custom" && (
                  <span className="text-muted-foreground ml-2 text-xs">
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
                className="bg-background [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              {customSizeInvalid && (
                <p className="text-destructive text-xs">
                  Enter a custom size greater than 0.
                </p>
              )}
            </div>
          )}

          {/* Clip Info */}
          <div className="border-border bg-background space-y-1 rounded border p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Start Time:</span>
              <span className="text-foreground font-medium">
                {formatTime(startTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">End Time:</span>
              <span className="text-foreground font-medium">
                {formatTime(endTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Duration:</span>
              <span className="text-foreground font-medium">
                {formatTime(endTime - startTime)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="border-border bg-secondary text-foreground hover:bg-secondary/80 rounded-md border px-4 py-2 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={
              (!exportPath && !homeFolder) ||
              (preset !== "nocompression" && customSizeInvalid)
            }
            className="bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70"
          >
            Export
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
