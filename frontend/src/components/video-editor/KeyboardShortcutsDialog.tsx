import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
}: KeyboardShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Playback */}
          <Section title="Playback">
            <Shortcut keys={["Space"]} description="Play / Pause" />
          </Section>

          {/* Navigation */}
          <Section title="Navigation">
            <Shortcut keys={["←"]} description="Skip backward 10s" />
            <Shortcut keys={["→"]} description="Skip forward 10s" />
            <Shortcut keys={["Home"]} description="Jump to start" />
            <Shortcut keys={["End"]} description="Jump to end" />
          </Section>

          {/* Markers */}
          <Section title="Markers">
            <Shortcut keys={["I"]} description="Set In point (start)" />
            <Shortcut keys={["O"]} description="Set Out point (end)" />
            <Shortcut keys={["X"]} description="Clear markers" />
          </Section>

          {/* Export */}
          <Section title="Export">
            <Shortcut keys={["Ctrl", "S"]} description="Open export dialog" />
          </Section>

          {/* Help */}
          <Section title="Help">
            <Shortcut keys={["?"]} description="Show this dialog" />
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Shortcut({
  keys,
  description,
}: {
  keys: string[];
  description: string;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{description}</span>
      <div className="flex gap-1">
        {keys.map((key, i) => (
          <kbd
            key={i}
            className="bg-secondary px-2 py-1 rounded text-xs font-mono border border-border min-w-[24px] text-center"
          >
            {key}
          </kbd>
        ))}
      </div>
    </div>
  );
}
