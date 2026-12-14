import { toast } from "@/lib/toast";
import { queryClient } from "@/lib/query-client";
import { billingService, type UsageWithSeats } from "@/services";
import { getStrings } from "@/i18n";

/** Rough cost shown before sending. Planning is cheap; longer build requests cost more. */
export function estimateCredits(text: string, mode: "plan" | "build") {
  if (mode === "plan") return 1;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return words > 30 ? 3 : 2;
}

/** Credits left right now (fresh from the server), counting the workspace monthly cap. */
export async function creditsLeftNow(): Promise<number> {
  const u = (await queryClient.fetchQuery({ queryKey: ["usage"], queryFn: billingService.getUsage, staleTime: 0 })) as UsageWithSeats;
  const limit = u.creditCap !== null && u.creditCap < u.credits.total ? u.creditCap : u.credits.total;
  return Math.max(0, limit - u.credits.used);
}

/** Charge the one shared balance, refresh the top bar and billing, and warn at the alert level. */
export async function chargeCredits(amount: number) {
  const { alertCrossed } = await billingService.spendCredits(amount);
  await queryClient.invalidateQueries({ queryKey: ["usage"] });
  if (alertCrossed !== null)
    toast.warning(getStrings().builder.credits.alert(alertCrossed), {
      description: getStrings().builder.credits.alertNote,
    });
}

/** The server already charged this reply: refresh the balance and warn at the alert level. */
export async function afterServerCharge(alertCrossed: number | null) {
  await queryClient.invalidateQueries({ queryKey: ["usage"] });
  if (alertCrossed !== null)
    toast.warning(getStrings().builder.credits.alert(alertCrossed), {
      description: getStrings().builder.credits.alertNote,
    });
}

/** Toast shown when a queued follow-up cannot run. */
export function notEnoughForFollowUp(cost: number, left: number) {
  const tr = getStrings().builder.credits;
  toast.warning(tr.waiting, { description: tr.waitingNote(cost, left) });
}
