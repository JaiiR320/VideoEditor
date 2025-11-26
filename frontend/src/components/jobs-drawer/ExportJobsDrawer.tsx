import { useState, useEffect } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ExportJobsPanel } from "./ExportJobsPanel";
import { GetExportJobs } from "../../../wailsjs/go/backend/App";
import { EventsOn, EventsOff } from "../../../wailsjs/runtime/runtime";
import { config } from "../../../wailsjs/go/models";

interface ExportJobsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportJobsDrawer({
  open,
  onOpenChange,
}: ExportJobsDrawerProps) {
  const [exportJobs, setExportJobs] = useState<config.ExportJob[]>([]);

  useEffect(() => {
    const loadExportJobs = async () => {
      try {
        const jobs = await GetExportJobs();
        setExportJobs(jobs || []);
      } catch (error) {
        console.error("Failed to load export jobs:", error);
      }
    };

    // Load jobs once on mount
    loadExportJobs();

    // Listen for export status events
    const handleStatusUpdate = (jobID: string, status: string) => {
      setExportJobs((prevJobs) => {
        // Check if job exists in our list
        const jobExists = prevJobs.some((job) => job.id === jobID);

        if (!jobExists) {
          // New job - reload all jobs to get it
          loadExportJobs();
          return prevJobs;
        }

        // Update existing job
        return prevJobs.map((job) => {
          if (job.id === jobID) {
            // Create new instance preserving the ExportJob type
            const updated = new config.ExportJob();
            Object.assign(updated, job, { status });
            return updated;
          }
          return job;
        });
      });
    };

    // Listen for export complete events
    const handleComplete = (jobID: string, actualSize: number) => {
      setExportJobs((prevJobs) =>
        prevJobs.map((job) => {
          if (job.id === jobID) {
            // Update job with completion state and actual file size
            const updated = new config.ExportJob();
            Object.assign(updated, job, {
              status: "completed",
              actualSize: actualSize,
            });
            return updated;
          }
          return job;
        }),
      );
    };

    const offProgress = EventsOn("export:progress", handleStatusUpdate);
    const offComplete = EventsOn("export:complete", handleComplete);

    // Cleanup event listeners on unmount
    return () => {
      offProgress();
      offComplete();
    };
  }, []);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="ml-auto h-full w-[400px] border-l border-slate-700 bg-slate-800">
        <ExportJobsPanel jobs={exportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
