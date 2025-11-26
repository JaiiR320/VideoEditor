import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectHomeFolder } from "wailsjs/go/backend/App";
import { FolderIcon } from "@/components/icons";

interface WelcomeScreenProps {
  onComplete: () => void;
}

export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleSelectFolder = async () => {
    try {
      setLoading(true);
      const folder = await SelectHomeFolder();
      if (folder) {
        onComplete();
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="bg-background flex h-full items-center justify-center">
      <div className="border-border bg-card max-w-md space-y-6 rounded-xl border p-8 text-center shadow-lg">
        <div className="space-y-2">
          <h1 className="text-foreground text-4xl font-bold">
            Welcome to Video Clip Editor
          </h1>
          <p className="text-muted-foreground text-lg">
            Get started by selecting a folder containing your video files
          </p>
        </div>

        <div className="pt-4">
          <Button
            onClick={handleSelectFolder}
            disabled={loading}
            size="lg"
            className="px-8 text-lg"
          >
            <FolderIcon className="mr-2 h-5 w-5" />
            Select Home Folder
          </Button>
        </div>

        <div className="text-muted-foreground space-y-3 pt-6 text-sm">
          <p>
            💡 This folder will be used to browse and select videos for editing
          </p>
          <p>📁 You can change this folder later from the video list</p>
        </div>
      </div>
    </div>
  );
}
