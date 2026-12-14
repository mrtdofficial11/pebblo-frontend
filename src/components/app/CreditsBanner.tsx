import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, X } from "lucide-react";
import { useCreditLimit } from "@/features/app/queries";
import { useStrings } from "@/i18n";
import { storage } from "@/lib/storage";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const KEY = "sr-credits-banner-dismissed";
const today = () => new Date().toISOString().slice(0, 10);

/** Shows at 80% and 100% credit usage. Dismissing hides it until tomorrow. */
export function CreditsBanner() {
  const s = useStrings();
  const { left, used, limit, by } = useCreditLimit();
  const data = left !== undefined;
  const [dismissed, setDismissed] = useState(() => storage.get<string | null>(KEY, null) === today());
  if (!data || dismissed) return null;
  const pct = limit ? used / limit : 0;
  if (pct < 0.8) return null;
  const out = pct >= 1;

  return (
    <div role="status" className={cn("flex items-center gap-3 px-4 py-2 text-sm", out ? "bg-severity-critical text-white" : "bg-severity-medium/15 text-foreground")}>
      <AlertTriangle className={cn("size-4 shrink-0", !out && "text-severity-medium")} aria-hidden />
      <p className="flex-1">
        {out ? s.app.creditsOut : s.app.creditsLow} {s.shell.creditsUsed(used, limit, by === "cap")}
      </p>
      <Link
        to={by === "cap" ? "/app/billing#spending" : "/app/billing"}
        onClick={() => trackEvent("upgrade_clicked", { source: "credits_banner" })}
        className={cn("rounded-input px-3 py-1 text-xs font-semibold", out ? "bg-white text-severity-critical" : "bg-primary text-primary-foreground")}
      >
        {by === "cap" ? s.shell.changeCap : s.app.upgrade}
      </Link>
      <button
        type="button"
        onClick={() => (storage.set(KEY, today()), setDismissed(true))}
        className="rounded-input p-1 hover:bg-black/10"
        aria-label={s.app.dismiss}
        title={s.app.dismiss}
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
