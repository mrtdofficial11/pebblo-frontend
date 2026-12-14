import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/overlays";
import { SeverityPill } from "./SeverityPill";
import { ScoreRing } from "./ScoreRing";
import { sampleFindings, type SampleFinding } from "@/content/checks";
import { trackEvent } from "@/lib/analytics";
import type { Severity } from "@/types";

export function FindingCard({ finding, onFix }: { finding: SampleFinding; onFix: (f: SampleFinding) => void }) {
  return (
    <li className="flex flex-col gap-3 rounded-input border p-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityPill severity={finding.severity} />
          <span className="text-xs capitalize text-muted-foreground">{finding.category}</span>
        </div>
        <p className="font-semibold">{finding.title}</p>
        <p className="text-sm text-muted-foreground">{finding.explanation}</p>
      </div>
      <Button size="sm" variant="secondary" onClick={() => onFix(finding)} className="shrink-0">
        <Sparkles aria-hidden /> Fix with AI
      </Button>
    </li>
  );
}

export function FixModal({ finding, onClose }: { finding: SampleFinding | null; onClose: () => void }) {
  return (
    <Dialog open={!!finding} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {finding && (
          <div className="space-y-4">
            <SeverityPill severity={finding.severity} />
            <DialogTitle>{finding.title}</DialogTitle>
            <DialogDescription>{finding.explanation}</DialogDescription>
            <div className="rounded-input bg-muted p-4 text-sm">
              <p className="mb-1 font-semibold">What the fix does</p>
              <p className="text-muted-foreground">{finding.fixSummary}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              In the app, the fix arrives as a pull request you can review. This is a sample.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>
                Close
              </Button>
              <Button
                onClick={() => {
                  trackEvent("sample_fix_pr", { finding: finding.id });
                  toast.success("Sample pull request opened", { description: "In the app this would be #42 on your repo." });
                  onClose();
                }}
              >
                Open pull request
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

type Filter = "all" | Extract<Severity, "critical" | "high" | "medium">;

/** Interactive sample report: score ring, severity tabs and findings. */
export function SampleReport({ animate = true }: { animate?: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState<SampleFinding | null>(null);
  const list = filter === "all" ? sampleFindings : sampleFindings.filter((f) => f.severity === filter);

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-5">
        <ScoreRing score={72} animate={animate} size={112} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sample report</p>
          <p className="text-lg font-semibold">glow-salon-booking</p>
          <p className="text-sm text-muted-foreground">2 critical · 2 high · 1 medium · 1 low</p>
        </div>
      </div>
      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v as Filter);
          trackEvent("sample_report_tab", { tab: v });
        }}
      >
        <TabsList aria-label="Filter findings by severity">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="critical">Critical</TabsTrigger>
          <TabsTrigger value="high">High</TabsTrigger>
          <TabsTrigger value="medium">Medium</TabsTrigger>
        </TabsList>
      </Tabs>
      <ul className="mt-4 space-y-3" aria-live="polite">
        {list.map((f) => (
          <FindingCard key={f.id} finding={f} onFix={setActive} />
        ))}
      </ul>
      <FixModal finding={active} onClose={() => setActive(null)} />
    </Card>
  );
}
