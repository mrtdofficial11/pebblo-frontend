import type { Currency } from "@/types";

/**
 * How Pebblo sells, set at build time so it matches the backend (pebblo-backend deploy/compose.yml passes the same values):
 * - VITE_GST_PERCENT: the backend's GST_PERCENT. 0 while you are not registered under GST: no GST is shown or
 *   added, and the "GST invoice for my business" option is hidden.
 * - VITE_CURRENCIES: "INR" or "INR,USD". USD needs Stripe; with INR only, the currency switch is hidden and
 *   Stripe is not mentioned.
 */
const ALL: Currency[] = ["INR", "USD"];

const listed = ((import.meta.env.VITE_CURRENCIES as string | undefined) || "INR,USD")
  .split(",")
  .map((c) => c.trim().toUpperCase())
  .filter((c): c is Currency => (ALL as string[]).includes(c));

export const currencies: Currency[] = listed.length ? ALL.filter((c) => listed.includes(c)) : ALL;
export const sellsUsd = currencies.includes("USD");
export const CURRENCY_LABEL: Record<Currency, string> = { INR: "INR (₹)", USD: "USD ($)" };

const gst = Number((import.meta.env.VITE_GST_PERCENT as string | undefined) || "18");
export const GST_PERCENT = Number.isFinite(gst) && gst >= 0 ? gst : 18;
export const gstRegistered = GST_PERCENT > 0;

/** A currency Pebblo sells in: the one given if it is offered, else the first offered. */
export const offeredCurrency = (c: Currency | undefined): Currency => (c && currencies.includes(c) ? c : currencies[0]!);
