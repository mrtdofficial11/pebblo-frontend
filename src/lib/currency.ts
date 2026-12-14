import type { Currency, Money } from "@/types";
import { offeredCurrency } from "@/config/sales";

const LOCALES: Record<Currency, string> = { INR: "en-IN", USD: "en-US" };

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALES[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function pick(money: Money, currency: Currency) {
  return money[currency];
}

/** INR for visitors whose browser reports an Indian time zone, else USD (when USD is offered). */
export function detectCurrency(): Currency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return offeredCurrency(tz === "Asia/Calcutta" || tz === "Asia/Kolkata" ? "INR" : "USD");
  } catch {
    return offeredCurrency("USD");
  }
}
