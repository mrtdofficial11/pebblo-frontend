import { Fragment, useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { plans, planPrice, pricingMatrix, type MatrixCell, type Plan } from "@/config/plans";
import { usePreferences } from "@/hooks/use-preferences";
import { formatCurrency } from "@/lib/currency";
import { trackEvent } from "@/lib/analytics";
import { appUrl, cn } from "@/lib/utils";
import { t } from "@/i18n";

export function PricingCard({ plan }: { plan: Plan }) {
  const { currency, cycle } = usePreferences();
  const price = planPrice(plan, cycle)[currency];
  const featured = !!plan.badge;

  return (
    <Card className={cn("relative flex flex-col p-6", featured && "border-primary ring-1 ring-primary")}>
      {plan.badge && (
        <Badge tone="primary" className="absolute -top-3 left-6 bg-primary text-primary-foreground">
          {plan.badge}
        </Badge>
      )}
      <h3 className="text-lg font-semibold">{plan.name}</h3>
      <p className="mt-1 min-h-10 text-sm text-muted-foreground">{plan.tagline}</p>
      <p className="mt-5 flex items-baseline gap-1">
        <span className="text-4xl font-bold tabular-nums">{formatCurrency(price, currency)}</span>
        <span className="text-sm text-muted-foreground">
          {cycle === "annual" ? t.billing.perYear : t.billing.perMonth}
        </span>
      </p>
      {cycle === "annual" && plan.monthly[currency] > 0 && (
        <p className="text-xs font-medium text-severity-pass">{t.billing.twoFree}</p>
      )}
      <ul className="mt-6 flex-1 space-y-2.5 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-severity-pass" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      <Button className="mt-6 w-full" variant={featured ? "default" : "secondary"} asChild>
        <a
          href={appUrl(`/signup?plan=${plan.id}`)}
          onClick={() => trackEvent("cta_click", { cta: "pricing_card", plan: plan.id, currency, cycle })}
        >
          {plan.cta}
        </a>
      </Button>
    </Card>
  );
}

function Cell({ value }: { value: MatrixCell }) {
  if (value === true) return <Check className="mx-auto size-4 text-severity-pass" aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-4 text-muted-foreground" aria-label="Not included" />;
  return <span className="font-medium">{value}</span>;
}

/** Full comparison: a sticky-header table on desktop, collapsible groups per plan on mobile. */
export function PricingMatrix() {
  const [openPlan, setOpenPlan] = useState<string | null>("pro");

  return (
    <>
      <div className="hidden overflow-x-auto rounded-card border md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Feature comparison across plans</caption>
          <thead className="sticky top-16 z-10 bg-background">
            <tr className="border-b">
              <th scope="col" className="p-4 text-left font-semibold">
                Feature
              </th>
              {plans.map((p) => (
                <th key={p.id} scope="col" className="p-4 text-center font-semibold">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pricingMatrix.map((group) => (
              <Fragment key={group.group}>
                <tr className="bg-surface">
                  <th colSpan={plans.length + 1} scope="colgroup" className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.group}
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr key={row.label} className="border-b last:border-0">
                    <th scope="row" className="p-4 text-left font-normal">
                      {row.label}
                    </th>
                    {plans.map((p) => (
                      <td key={p.id} className="p-4 text-center">
                        <Cell value={row.values[p.id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {plans.map((p) => {
          const open = openPlan === p.id;
          return (
            <div key={p.id} className="rounded-card border">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenPlan(open ? null : p.id)}
                className="flex w-full items-center justify-between p-4 font-semibold"
              >
                {p.name}
                <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
              </button>
              {open && (
                <dl className="border-t px-4 pb-4">
                  {pricingMatrix.flatMap((g) =>
                    g.rows.map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-4 border-b py-3 text-sm last:border-0">
                        <dt>{row.label}</dt>
                        <dd>
                          <Cell value={row.values[p.id]} />
                        </dd>
                      </div>
                    )),
                  )}
                </dl>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
