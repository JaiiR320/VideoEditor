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
    <div className="border-border bg-card/90 border-b p-4 shadow-sm backdrop-blur">
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-3">{videoDrawerTrigger}</div>
        <h1 className="text-foreground absolute left-1/2 -translate-x-1/2 transform text-xl font-semibold">
          Video Clip Editor
        </h1>
        <div className="flex items-center gap-3">{exportJobsDrawerTrigger}</div>
      </div>
    </div>
  );
}
