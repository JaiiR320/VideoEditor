import type { ReactNode } from "react";

interface HeaderProps {
  videoDrawerTrigger: ReactNode;
  exportJobsDrawerTrigger: ReactNode;
}

export function Header({
  videoDrawerTrigger,
  exportJobsDrawerTrigger,
}: HeaderProps) {
  return (
    <div className="bg-slate-800 p-4 border-b border-slate-700">
      <div className="flex items-center justify-between relative">
        <div className="flex items-center gap-3">{videoDrawerTrigger}</div>
        <h1 className="text-xl font-bold text-white absolute left-1/2 transform -translate-x-1/2">
          Video Clip Editor
        </h1>
        <div className="flex items-center gap-3">{exportJobsDrawerTrigger}</div>
      </div>
    </div>
  );
}
