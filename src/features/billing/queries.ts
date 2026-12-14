import { useQuery, useQueryClient } from "@tanstack/react-query";
import { billingService, settingsService } from "@/services";

export const billingKeys = {
  subscription: ["subscription"] as const,
  invoices: ["invoices"] as const,
  autopay: ["autopay"] as const,
  details: ["billing-details"] as const,
  settings: ["settings"] as const,
};

export const useSubscription = () => useQuery({ queryKey: billingKeys.subscription, queryFn: billingService.getSubscription });
export const useInvoices = () => useQuery({ queryKey: billingKeys.invoices, queryFn: billingService.listInvoices });
export const useAutopay = (enabled = true) => useQuery({ queryKey: billingKeys.autopay, queryFn: billingService.getAutopay, enabled });
export const useBillingDetails = () => useQuery({ queryKey: billingKeys.details, queryFn: billingService.getBillingDetails });
export const useSettings = () => useQuery({ queryKey: billingKeys.settings, queryFn: settingsService.getAll });

/** Refresh everything that depends on billing state. */
export function useRefreshBilling() {
  const qc = useQueryClient();
  return () => {
    for (const key of [billingKeys.subscription, billingKeys.invoices, billingKeys.autopay, ["usage"], billingKeys.settings]) qc.invalidateQueries({ queryKey: key });
  };
}
