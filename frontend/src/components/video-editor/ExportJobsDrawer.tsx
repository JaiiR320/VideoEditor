import { useState, useEffect } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { ExportJobsPanel } from "./ExportJobsPanel";
import { GetExportJobs } from "../../../wailsjs/go/main/App";
import { main } from "../../../wailsjs/go/models";

interface ExportJobsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportJobsDrawer({
  open,
  onOpenChange,
}: ExportJobsDrawerProps) {
  const [exportJobs, setExportJobs] = useState<main.ExportJob[]>([]);

  useEffect(() => {
    const loadExportJobs = async () => {
      try {
        const jobs = await GetExportJobs();
        setExportJobs(jobs || []);
      } catch (error) {
        console.error("Failed to load export jobs:", error);
      }
    };

    // Load immediately
    loadExportJobs();

    // Poll for export job updates every 2 seconds
    const interval = setInterval(() => {
      loadExportJobs();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-full w-[400px] ml-auto bg-slate-800 border-l border-slate-700">
        <ExportJobsPanel jobs={exportJobs} />
      </DrawerContent>
    </Drawer>
  );
}
