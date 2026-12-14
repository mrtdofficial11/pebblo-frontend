import { Copy, Lock, ShieldCheck } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import type { ScanRecord } from "@/types";
import { useStrings } from "@/i18n";
import { site } from "@/config/site";

export function BadgeSection({ scan }: { scan: ScanRecord }) {
  const tr = useStrings().checks.badge;
  const score = scan.score ?? 0;
  const critical = scan.counts?.critical ?? 0;
  const unlocked = score >= 85 && critical === 0;
  const snippet = `<a href="${site.url}/verify/${scan.id}"><img src="${site.url}/badge/${scan.id}.svg" alt="${tr.alt(score)}" height="32" /></a>`;

  return (
    <Card className="p-6">
      <h2 className="font-semibold">{tr.title}</h2>
      {unlocked ? (
        <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
          <div className="inline-flex items-center gap-2 rounded-input border bg-background px-3 py-2 shadow-sm">
            <ShieldCheck className="size-5 text-severity-pass" aria-hidden />
            <span className="text-sm font-semibold">{tr.label}</span>
            <span className="rounded-[4px] bg-severity-pass px-1.5 text-xs font-bold text-white">{score}/100</span>
          </div>
          <div className="min-w-0">
            <p className="mb-2 text-sm text-muted-foreground">{tr.addIt}</p>
            <div className="flex items-start gap-2">
              <pre className="min-w-0 flex-1 overflow-x-auto rounded-input bg-muted p-3 font-mono text-xs">{snippet}</pre>
              <Button size="sm" variant="secondary" onClick={() => navigator.clipboard?.writeText(snippet).then(() => toast.success(tr.copied))}>
                <Copy aria-hidden /> {tr.copy}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4" aria-hidden />
          {critical > 0
            ? tr.fixCritical(critical, score)
            : tr.reach(score)}
        </p>
      )}
    </Card>
  );
}
