import { Moon, Sun } from "lucide-react";
import { Segmented } from "@/components/ui/overlays";
import { usePreferences } from "@/hooks/use-preferences";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";
import { currencies } from "@/config/sales";
import type { BillingCycle, Currency } from "@/types";

export function CurrencyToggle({ className }: { className?: string }) {
  const { currency, setCurrency } = usePreferences();
  if (currencies.length < 2) return null;
  return (
    <Segmented<Currency>
      label={t.currency.label}
      value={currency}
      className={className}
      options={[
        { value: "INR", label: "₹ INR" },
        { value: "USD", label: "$ USD" },
      ]}
      onChange={(c) => {
        setCurrency(c);
        trackEvent("currency_changed", { currency: c });
      }}
    />
  );
}

export function BillingCycleToggle() {
  const { cycle, setCycle } = usePreferences();
  return (
    <Segmented<BillingCycle>
      label="Billing cycle"
      value={cycle}
      options={[
        { value: "monthly", label: t.billing.monthly },
        {
          value: "annual",
          label: (
            <>
              {t.billing.annual} <span className="opacity-80">· {t.billing.twoFree}</span>
            </>
          ),
        },
      ]}
      onChange={(c) => {
        setCycle(c);
        trackEvent("billing_cycle_changed", { cycle: c });
      }}
    />
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = usePreferences();
  const dark =
    theme === "dark" || (theme === "system" && typeof window !== "undefined" && document.documentElement.classList.contains("dark"));
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="inline-flex size-10 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground"
      aria-label={t.theme.toggle}
      title={dark ? t.theme.light : t.theme.dark}
    >
      {dark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  );
}
