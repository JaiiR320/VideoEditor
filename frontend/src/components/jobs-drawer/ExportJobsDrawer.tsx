import { useState, useEffect, useCallback } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ExportJobsPanel } from "./ExportJobsPanel";
import { GetExportJobs } from "wailsjs/go/backend/App";
import { EventsOn } from "wailsjs/runtime/runtime";
import { config } from "wailsjs/go/models";

interface ExportJobsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportJobsDrawer({
  open,
  onOpenChange,
}: ExportJobsDrawerProps) {
  const [exportJobs, setExportJobs] = useState<config.ExportJob[]>([]);

  const loadExportJobs = useCallback(async () => {
    try {
      const jobs = await GetExportJobs();
      setExportJobs(jobs || []);
    } catch (error) {
      console.error("Failed to load export jobs:", error);
    }
  }, []);

  useEffect(() => {
    // Load jobs once on mount (safe: only runs once, no cascading renders)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExportJobs();

    // Event handlers
    const handleStatusUpdate = (jobID: string, status: string) => {
      setExportJobs((prevJobs) => {
        const exists = prevJobs.some((job) => job.id === jobID);
        if (!exists) {
          loadExportJobs();
          return prevJobs;
        }
        return prevJobs.map((job) =>
          job.id === jobID ? { ...job, status } : job,
        );
      });
    };

    const handleComplete = (jobID: string, actualSize: number) => {
      setExportJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.id === jobID ? { ...job, status: "completed", actualSize } : job,
        ),
      );
    };

    // Register event listeners
    const offProgress = EventsOn("export:progress", handleStatusUpdate);
    const offComplete = EventsOn("export:complete", handleComplete);

    return () => {
      offProgress();
      offComplete();
    };
  }, [loadExportJobs]);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="ml-auto h-full w-[400px] border-l border-slate-700 bg-slate-800">
        <ExportJobsPanel jobs={exportJobs} onJobsChanged={loadExportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
