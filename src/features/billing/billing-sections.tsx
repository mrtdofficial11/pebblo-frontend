import { gstRegistered } from "@/config/sales";
import { useState } from "react";
import { AlertTriangle, Download, Minus, Plus } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { ErrorState } from "@/components/app/states";
import { creditPacks, extraAiFix } from "@/config/plans";
import { useUsage } from "@/features/app/queries";
import { billingService, type UsageWithSeats } from "@/services";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useCheckout } from "./CheckoutDialog";
import { useInvoices, useRefreshBilling } from "./queries";
import { useStrings } from "@/i18n";

/** `calm`: being at the limit is normal (all seats taken), so it gets a note instead of a red warning. */
function Meter({ label, used, total, action, calm }: { label: string; used: number; total: number | "unlimited"; action?: React.ReactNode; calm?: boolean }) {
  const tr = useStrings().billingApp.usage;
  const pct = total === "unlimited" ? 0 : total === 0 ? 100 : Math.min(100, Math.round((used / total) * 100));
  // A limit of 0 means the plan doesn't include it: a hint, not a red warning.
  const level = total === "unlimited" ? "ok" : total === 0 ? "none" : calm && used <= total ? (used === total ? "calm" : "ok") : pct >= 100 ? "full" : pct >= 80 ? "warn" : "ok";
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{total === "unlimited" ? tr.unlimited(used) : tr.of(used, total)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-pill bg-muted" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-full rounded-pill transition-all", level === "none" ? "bg-transparent" : level === "full" ? "bg-severity-critical" : level === "warn" ? "bg-severity-medium" : "bg-primary")} style={{ width: total === "unlimited" ? "100%" : `${pct}%`, opacity: total === "unlimited" ? 0.25 : 1 }} />
      </div>
      {(level === "none" || level === "calm") && (
        <p className="mt-1.5 text-xs text-muted-foreground">
          {level === "none" ? tr.notIncluded : tr.allUsed} {action}
        </p>
      )}
      {(level === "full" || level === "warn") && (
        <p className={cn("mt-1.5 flex items-center gap-1.5 text-xs font-medium", level === "full" ? "text-severity-critical" : "text-severity-medium")}>
          <AlertTriangle className="size-3.5" aria-hidden /> {level === "full" ? tr.full : tr.pct(pct)} {action}
        </p>
      )}
    </div>
  );
}

export function UsageCard({ onUpgrade }: { onUpgrade: () => void }) {
  const tr = useStrings().billingApp.usage;
  const { data, isPending, isError, refetch } = useUsage();
  const u = data as UsageWithSeats | undefined;
  const upgrade = <button type="button" onClick={onUpgrade} className="underline underline-offset-2">{tr.upgrade}</button>;
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-semibold">{tr.title}</h2>
        {u && <p className="text-xs text-muted-foreground">{tr.resets(formatDate(u.resetsAt))}</p>}
      </div>
      {isPending ? (
        <div className="space-y-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-8" />)}</div>
      ) : isError || !u ? (
        <ErrorState onRetry={() => refetch()} className="py-6" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <Meter label={tr.credits} used={u.credits.used} total={u.credits.total} action={upgrade} />
          <Meter label={tr.scans} used={u.scans.used} total={u.scans.total} action={upgrade} />
          <Meter label={tr.fixes} used={u.aiFixes.used} total={u.aiFixes.total} action={upgrade} />
          <Meter label={tr.projects} used={u.projects.used} total={u.projects.total} action={upgrade} />
          <Meter label={tr.seats} used={u.seats.used} total={u.seats.total} action={upgrade} calm />
        </div>
      )}
    </Card>
  );
}

export function AddOnsCard() {
  const tr = useStrings().billingApp.addOns;
  const currency = usePreferences((s) => s.currency);
  const openCheckout = useCheckout((s) => s.open);
  const refresh = useRefreshBilling();
  const [qty, setQty] = useState(1);
  const fixPrice = { INR: extraAiFix.INR * qty, USD: extraAiFix.USD * qty };

  return (
    <Card className="p-6">
      <h2 className="font-semibold">{tr.title}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-card border p-4">
          <p className="font-medium">{tr.fixes}</p>
          <p className="text-sm text-muted-foreground">{tr.each(formatCurrency(extraAiFix[currency], currency))}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex items-center rounded-input border" role="group" aria-label={tr.quantity}>
              <button type="button" className="flex size-9 items-center justify-center disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label={tr.fewer}><Minus className="size-4" aria-hidden /></button>
              <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" className="flex size-9 items-center justify-center disabled:opacity-40" onClick={() => setQty((q) => Math.min(20, q + 1))} disabled={qty >= 20} aria-label={tr.more}><Plus className="size-4" aria-hidden /></button>
            </div>
            <Button size="sm" onClick={() => openCheckout({ item: tr.fixItem(qty), price: fixPrice, purchase: { kind: "ai_fixes", quantity: qty }, onPaid: async (o, server) => (server || (await billingService.addOn("ai_fixes", qty, { amount: o.amount, currency: o.currency })), refresh(), toast.success(tr.fixesAdded(qty))) })}>
              {tr.buy(formatCurrency(fixPrice[currency], currency))}
            </Button>
          </div>
        </div>
        <div className="rounded-card border p-4">
          <p className="font-medium">{tr.packs}</p>
          <p className="text-sm text-muted-foreground">{tr.packsNote}</p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {creditPacks.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => openCheckout({ item: tr.packItem(p.credits), price: p.price, purchase: { kind: "credits", packId: p.id }, onPaid: async (o, server) => (server || (await billingService.addOn("credits", p.credits, { amount: o.amount, currency: o.currency })), refresh(), toast.success(tr.creditsAdded(p.credits))) })} className="w-full rounded-input border p-2 text-center hover:border-primary/60">
                  <span className="block font-semibold">{p.credits}</span>
                  <span className="block text-xs text-muted-foreground">{formatCurrency(p.price[currency], currency)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

const invoiceStatus = { paid: "bg-severity-pass/10 text-severity-pass", failed: "bg-severity-critical/10 text-severity-critical", refunded: "bg-muted text-muted-foreground" };

export function InvoicesCard() {
  const tr = useStrings().billingApp.invoices;
  const { data, isPending, isError, refetch } = useInvoices();
  return (
    <Card className="p-6">
      <h2 className="mb-4 font-semibold">{tr.title}</h2>
      {isPending ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} className="py-6" />
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr.empty}</p>
      ) : (
        <div className="relative -mx-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th scope="col" className="px-6 py-2 font-medium">{tr.cols.invoice}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.date}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.amount}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.status}</th><th scope="col" className="px-6 py-2"><span className="sr-only">{tr.cols.download}</span></th></tr>
            </thead>
            <tbody>
              {data.map((inv) => (
                <tr key={inv.id} className="border-t">
                  <td className="px-6 py-3 font-mono text-xs">{inv.number}</td>
                  <td className="px-2 py-3 text-muted-foreground">{formatDate(inv.date)}</td>
                  <td className="px-2 py-3 tabular-nums">{formatCurrency(inv.amount, inv.currency)}</td>
                  <td className="px-2 py-3"><span className={cn("rounded-pill px-2 py-0.5 text-xs font-semibold", invoiceStatus[inv.status])}>{tr.statuses[inv.status]}</span></td>
                  <td className="px-6 py-3 text-right">
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => billingService.downloadInvoice(inv).then((saved) => !saved && toast.success(tr.downloaded(inv.number)), (e) => toast.error(e instanceof Error ? e.message : String(e)))} aria-label={tr.download(inv.number)}><Download aria-hidden /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{gstRegistered ? tr.gst : tr.noGst}</p>
    </Card>
  );
}
