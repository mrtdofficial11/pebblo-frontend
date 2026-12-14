import { CURRENCY_LABEL, currencies, offeredCurrency } from "@/config/sales";
import { useState } from "react";
import { pendingStartPath } from "@/lib/pending-start";
import { useNavigate } from "react-router-dom";
import { Check, Hammer, Layers, Wrench } from "lucide-react";
import { toast } from "@/lib/toast";
import { Seo } from "@/components/Seo";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/primitives";
import { authService } from "@/services";
import { useSession } from "@/hooks/use-session";
import { usePreferences } from "@/hooks/use-preferences";
import { detectCurrency } from "@/lib/currency";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { Currency, OnboardingAnswers } from "@/types";
import { useStrings } from "@/i18n";

const goals = [
  { value: "build", icon: Hammer, next: "/app/new" },
  { value: "import", icon: Wrench, next: "/app/import" },
  { value: "both", icon: Layers, next: "/app" },
] as const;

const tools = ["Lovable", "Bolt", "Replit", "Emergent", "Base44", "v0", "Cursor", "None yet"];
const countries = ["India", "United States", "United Kingdom", "Canada", "Australia", "Singapore", "United Arab Emirates", "Germany", "Other"];

export default function OnboardingPage() {
  const l = useStrings().auth.onboarding;
  const navigate = useNavigate();
  const setUser = useSession((s) => s.setUser);
  const setCurrency = usePreferences((s) => s.setCurrency);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [a, setA] = useState<OnboardingAnswers>({
    goal: "both",
    tools: [],
    country: detectCurrency() === "INR" ? "India" : "United States",
    currency: detectCurrency(),
  });

  const finish = async (skipped = false) => {
    setSaving(true);
    try {
      const user = await authService.saveOnboarding(a);
      setUser(user);
      setCurrency(a.currency);
      trackEvent("onboarding_done", { goal: a.goal, skipped });
      navigate(pendingStartPath() ?? goals.find((g) => g.value === a.goal)!.next, { replace: true });
    } catch {
      toast.error(l.saveFailed);
      setSaving(false);
    }
  };

  const toggleTool = (t: string) =>
    setA((s) => {
      if (t === "None yet") return { ...s, tools: s.tools.includes(t) ? [] : [t] };
      const rest = s.tools.filter((x) => x !== "None yet");
      return { ...s, tools: rest.includes(t) ? rest.filter((x) => x !== t) : [...rest, t] };
    });

  const titles = l.titles;

  return (
    <div className="min-h-screen bg-surface">
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      <header className="flex h-16 items-center justify-between px-6">
        <Logo to="/app" />
        <Button variant="ghost" size="sm" onClick={() => finish(true)} disabled={saving}>
          {l.skip}
        </Button>
      </header>
      <main className="mx-auto max-w-xl px-6 pb-16 pt-6">
        <div
          className="h-1.5 overflow-hidden rounded-pill bg-muted"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step + 1}
          aria-label={l.step(step + 1, 3)}
        >
          <div className="h-full rounded-pill bg-primary transition-all duration-300" style={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>
        <p className="mt-6 text-sm font-medium text-muted-foreground">{l.step(step + 1, 3)}</p>
        <h1 className="mt-1 text-2xl font-bold">{titles[step]}</h1>

        <div className="mt-8">
          {step === 0 && (
            <div role="radiogroup" aria-label={titles[0]} className="grid gap-3">
              {goals.map(({ value, icon: Icon }) => {
                const on = a.goal === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setA((s) => ({ ...s, goal: value }))}
                    className={cn(
                      "flex items-center gap-4 rounded-card border bg-background p-5 text-left transition-colors hover:border-primary/60",
                      on && "border-primary ring-1 ring-primary",
                    )}
                  >
                    <span className="flex size-10 items-center justify-center rounded-input bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="flex-1 font-semibold">{l.goals[value]}</span>
                    {on && <Check className="size-5 text-primary" aria-hidden />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={titles[1]}>
              {tools.map((t) => {
                const on = a.tools.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleTool(t)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-pill border bg-background px-4 text-sm font-medium transition-colors",
                      on ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/60",
                    )}
                  >
                    {on && <Check className="size-4" aria-hidden />}
                    {t === "None yet" ? l.noneYet : t}
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <Field id="ob-country" label={l.country}>
                <Select
                  id="ob-country"
                  value={a.country}
                  onChange={(e) => {
                    const country = e.target.value;
                    setA((s) => ({ ...s, country, currency: offeredCurrency(country === "India" ? "INR" : "USD") }));
                  }}
                >
                  {countries.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              {currencies.length > 1 && (
                <Field id="ob-currency" label={l.currency} hint={l.currencyHint}>
                  <Select id="ob-currency" value={a.currency} onChange={(e) => setA((s) => ({ ...s, currency: e.target.value as Currency }))}>
                    {currencies.map((c) => <option key={c} value={c}>{CURRENCY_LABEL[c]}</option>)}
                  </Select>
                </Field>
              )}
              <Field id="ob-building" label={l.building}>
                <Textarea
                  id="ob-building"
                  placeholder={l.buildingPlaceholder}
                  value={a.building ?? ""}
                  onChange={(e) => setA((s) => ({ ...s, building: e.target.value }))}
                />
              </Field>
            </div>
          )}
        </div>

        <div className="mt-10 flex justify-between gap-3">
          <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || saving}>
            {l.back}
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep((s) => s + 1)}>{l.continue}</Button>
          ) : (
            <Button onClick={() => finish()} loading={saving}>
              {l.finish}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
