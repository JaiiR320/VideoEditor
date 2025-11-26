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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExportJobs();

    const handleStatusUpdate = (jobID: string, status: string) => {
      setExportJobs((prev) => {
        const exists = prev.some((job) => job.id === jobID);
        if (!exists) {
          loadExportJobs();
          return prev;
        }
        return prev.map((job) => (job.id === jobID ? { ...job, status } : job));
      });
    };

    const handleComplete = (jobID: string, actualSize: number) => {
      setExportJobs((prev) => {
        const exists = prev.some((job) => job.id === jobID);
        if (!exists) {
          loadExportJobs();
          return prev;
        }
        return prev.map((job) =>
          job.id === jobID ? { ...job, status: "completed", actualSize } : job,
        );
      });
    };

    const offProgress = EventsOn("export:progress", handleStatusUpdate);
    const offComplete = EventsOn("export:complete", handleComplete);

    return () => {
      offProgress();
      offComplete();
    };
  }, [loadExportJobs]);

  // Refresh when drawer opens to ensure latest state.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExportJobs();
  }, [open, loadExportJobs]);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-border bg-card/95 ml-auto h-full w-[400px] border-l backdrop-blur">
        <ExportJobsPanel jobs={exportJobs} onJobsChanged={loadExportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
