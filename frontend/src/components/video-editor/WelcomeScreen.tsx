import { Button } from "@/components/ui/button";

interface WelcomeScreenProps {
  onSelectFolder: () => void;
  loading: boolean;
}

export function WelcomeScreen({ onSelectFolder, loading }: WelcomeScreenProps) {
  return (
    <div className="flex items-center justify-center h-full bg-slate-900">
      <div className="text-center space-y-6 max-w-md p-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-white">Welcome to Video Clip Editor</h1>
          <p className="text-slate-400 text-lg">
            Get started by selecting a folder containing your video files
          </p>
        </div>

        <div className="pt-4">
          <Button
            onClick={onSelectFolder}
            disabled={loading}
            size="lg"
            className="text-lg px-8"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
              />
            </svg>
            Select Home Folder
          </Button>
        </div>

        <div className="pt-6 space-y-3 text-sm text-slate-500">
          <p>💡 This folder will be used to browse and select videos for editing</p>
          <p>📁 You can change this folder later from the video list</p>
        </div>
      </div>
    </div>
  );
}
