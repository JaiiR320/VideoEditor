import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectHomeFolder } from "../../../wailsjs/go/backend/App";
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
    <div className="flex items-center justify-center h-full bg-slate-900">
      <div className="text-center space-y-6 max-w-md p-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-white">
            Welcome to Video Clip Editor
          </h1>
          <p className="text-slate-400 text-lg">
            Get started by selecting a folder containing your video files
          </p>
        </div>

        <div className="pt-4">
          <Button
            onClick={handleSelectFolder}
            disabled={loading}
            size="lg"
            className="text-lg px-8"
          >
            <FolderIcon className="w-5 h-5 mr-2" />
            Select Home Folder
          </Button>
        </div>

        <div className="pt-6 space-y-3 text-sm text-slate-500">
          <p>
            💡 This folder will be used to browse and select videos for editing
          </p>
          <p>📁 You can change this folder later from the video list</p>
        </div>
      </div>
    </div>
  );
}
