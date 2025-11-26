import { useState, useEffect, useCallback } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ExportJobsPanel } from "./ExportJobsPanel";
import { GetExportJobs } from "wailsjs/go/backend/App";
import { EventsOn } from "wailsjs/runtime/runtime";
import { config } from "wailsjs/go/models";
import { useRef } from "react";

interface ExportJobsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportJobsDrawer({
  open,
  onOpenChange,
}: ExportJobsDrawerProps) {
  const [exportJobs, setExportJobs] = useState<config.ExportJob[]>([]);
  const pendingUpdatesRef = useRef<Map<string, Partial<config.ExportJob>>>(
    new Map(),
  );
  const flushTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPending = useCallback(() => {
    if (pendingUpdatesRef.current.size === 0) return;
    const updates = pendingUpdatesRef.current;
    pendingUpdatesRef.current = new Map();
    setExportJobs((prev) => {
      let changed = false;
      const next = prev.map((job) => {
        const update = updates.get(job.id);
        if (!update) return job;
        const updatedJob = { ...job, ...update };
        if (
          updatedJob.status === job.status &&
          updatedJob.actualSize === job.actualSize
        ) {
          return job;
        }
        changed = true;
        return updatedJob;
      });
      // If updates contain new jobs not yet in state, append them.
      updates.forEach((update, id) => {
        const exists = next.some((job) => job.id === id);
        if (!exists) {
          changed = true;
          next.push({
            id,
            fileName: "",
            outputPath: "",
            startTime: 0,
            endTime: 0,
            targetSize: 0,
            createdAt: new Date().toISOString(),
            status: "pending",
            ...update,
          });
        }
      });
      return changed ? next : prev;
    });
  }, []);

  const scheduleFlush = useCallback(() => {
    if (flushTimeoutRef.current) return;
    flushTimeoutRef.current = setTimeout(() => {
      flushTimeoutRef.current = null;
      flushPending();
    }, 120);
  }, [flushPending]);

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
      pendingUpdatesRef.current.set(jobID, { status });
      scheduleFlush();
    };

    const handleComplete = (jobID: string, actualSize: number) => {
      pendingUpdatesRef.current.set(jobID, {
        status: "completed",
        actualSize,
      });
      scheduleFlush();
    };

    // Register event listeners
    const offProgress = EventsOn("export:progress", handleStatusUpdate);
    const offComplete = EventsOn("export:complete", handleComplete);

    return () => {
      if (flushTimeoutRef.current) {
        clearTimeout(flushTimeoutRef.current);
        flushTimeoutRef.current = null;
      }
      offProgress();
      offComplete();
    };
  }, [loadExportJobs, scheduleFlush]);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-border bg-card/95 ml-auto h-full w-[400px] border-l backdrop-blur">
        <ExportJobsPanel jobs={exportJobs} onJobsChanged={loadExportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
