import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { Severity } from "@/types";
import { cn } from "@/lib/utils";

const styles: Record<Severity, { cls: string; icon: typeof Info; label: string }> = {
  critical: { cls: "bg-severity-critical/10 text-severity-critical", icon: AlertOctagon, label: "Critical" },
  high: { cls: "bg-severity-high/10 text-severity-high", icon: ShieldAlert, label: "High" },
  medium: { cls: "bg-severity-medium/10 text-severity-medium", icon: AlertTriangle, label: "Medium" },
  low: { cls: "bg-severity-low/10 text-severity-low", icon: Info, label: "Low" },
};

/** Colour is never the only signal: every pill carries an icon and text. */
export function SeverityPill({ severity, className }: { severity: Severity; className?: string }) {
  const { cls, icon: Icon, label } = styles[severity];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-semibold", cls, className)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
