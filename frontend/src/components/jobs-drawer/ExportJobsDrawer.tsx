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

    // Listen for export progress events
    const handleProgress = (
      jobID: string,
      status: string,
      progress: number,
    ) => {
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
            Object.assign(updated, job, { status, progress });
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
              progress: 100,
              actualSize: actualSize,
            });
            return updated;
          }
          return job;
        }),
      );
    };

    EventsOn("export:progress", handleProgress);
    EventsOn("export:complete", handleComplete);

    // Cleanup event listeners on unmount
    return () => {
      EventsOff("export:progress");
      EventsOff("export:complete");
    };
  }, []);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-full w-[400px] ml-auto bg-slate-800 border-l border-slate-700">
        <ExportJobsPanel jobs={exportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
