import { gstRegistered } from "@/config/sales";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { billingService } from "@/services";
import { useBillingDetails, useRefreshBilling } from "./queries";
import { useStrings } from "@/i18n";
import { GST_STATE_NAMES, stateCodeOf } from "@/config/gst-states";

/** Indian GSTIN: 2-digit state code, PAN (10), entity number, Z, checksum. */
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

type Tr = ReturnType<typeof useStrings>["billingFlow"]["details"];
/** Businesses (a GST invoice in their name) and buyers outside India give a full address; individuals in India only their state. */
const needsAddress = (v: { business?: boolean; country: string }) => !!v.business || v.country !== "India";

const schemaFor = (tr: Tr) => z.object({
  name: z.string().trim().min(2, tr.nameError),
  business: z.boolean().optional(),
  company: z.string().trim().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .refine((v) => !v || GSTIN_RE.test(v), tr.gstinError),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
  state: z.string().optional(),
  country: z.string().min(2),
})
  .refine((v) => !(v.business && v.country === "India") || (v.company ?? "").length >= 2, { message: tr.companyError, path: ["company"] })
  .refine((v) => !needsAddress(v) || (v.address ?? "").length >= 5, { message: tr.addressError, path: ["address"] })
  .refine((v) => !needsAddress(v) || (v.city ?? "").length >= 2, { message: tr.cityError, path: ["city"] })
  .refine((v) => !needsAddress(v) || (v.postalCode ?? "").length >= 4, { message: tr.postalError, path: ["postalCode"] })
  .refine((v) => v.country !== "India" || !!v.state, { message: tr.stateError, path: ["state"] })
  .refine((v) => v.country !== "India" || !v.gstin || !v.state || stateCodeOf(v.state) === v.gstin.slice(0, 2), { message: tr.gstinStateError, path: ["gstin"] });
type Values = z.infer<ReturnType<typeof schemaFor>>;

const countries = ["India", "United States", "United Kingdom", "Singapore", "United Arab Emirates", "Canada", "Australia", "Germany"];

export function BillingDetailsForm() {
  const tr = useStrings().billingFlow.details;
  const schema = useMemo(() => schemaFor(tr), [tr]);
  const { data, isPending } = useBillingDetails();
  const refresh = useRefreshBilling();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { country: "India", business: false } });
  useEffect(() => {
    if (data)
      reset({
        ...data,
        business: gstRegistered && !!(data.company || data.gstin || (data.country === "India" && data.address)),
        company: data.company ?? "",
        gstin: data.gstin ?? "",
        address: data.address ?? "",
        city: data.city ?? "",
        postalCode: data.postalCode ?? "",
        state: data.state ?? "",
      });
  }, [data, reset]);
  const india = watch("country") === "India";
  const business = !!watch("business");
  const showAddress = needsAddress({ business, country: watch("country") ?? "India" });

  const onSubmit = async (v: Values) => {
    try {
      // Individuals in India send only name, country and state; hidden fields are not saved.
      const { business: biz, ...rest } = v;
      const out = india && !biz ? { name: rest.name, country: rest.country, state: rest.state } : india ? rest : { ...rest, gstin: undefined, state: undefined };
      await billingService.saveBillingDetails(out);
      refresh();
      reset(v);
      toast.success(tr.saved);
    } catch {
      toast.error(tr.failed);
    }
  };

  const a = (k: keyof Values) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `bd-${k}-error` : undefined });
  if (isPending) return <Card className="space-y-3 p-6"><Skeleton className="h-6 w-40" /><Skeleton className="h-40" /></Card>;

  return (
    <Card className="p-6">
      <h2 className="font-semibold">{tr.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{tr.intro}</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field id="bd-name" label={tr.name} error={errors.name?.message}><Input id="bd-name" autoComplete="name" {...register("name")} {...a("name")} /></Field>
        <Field id="bd-country" label={tr.country}><Select id="bd-country" autoComplete="country-name" {...register("country")}>{countries.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        {india && (
          <Field id="bd-state" label={tr.state} error={errors.state?.message} hint={gstRegistered ? tr.stateHint : tr.stateHintPlain}>
            <Select id="bd-state" autoComplete="address-level1" {...register("state")} {...a("state")}>
              <option value="">{tr.statePick}</option>
              {GST_STATE_NAMES.map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
        )}
        {india && gstRegistered && (
          <label className="flex cursor-pointer items-start gap-2 sm:col-span-2">
            <input type="checkbox" className="mt-1 size-4 accent-[hsl(var(--primary))]" {...register("business")} />
            <span>
              <span className="text-sm font-medium">{tr.business}</span>
              <span className="block text-xs text-muted-foreground">{tr.businessHint}</span>
            </span>
          </label>
        )}
        {(business || !india) && <Field id="bd-company" label={india ? tr.companyRequired : tr.company} error={errors.company?.message}><Input id="bd-company" autoComplete="organization" {...register("company")} {...a("company")} /></Field>}
        {india && business && (
          <Field id="bd-gstin" label={tr.gstin} error={errors.gstin?.message} hint={tr.gstinHint}>
            <Input id="bd-gstin" className="uppercase" maxLength={15} {...register("gstin")} {...a("gstin")} />
          </Field>
        )}
        {showAddress && (
          <>
            <div className="sm:col-span-2"><Field id="bd-address" label={tr.address} error={errors.address?.message}><Input id="bd-address" autoComplete="street-address" {...register("address")} {...a("address")} /></Field></div>
            <Field id="bd-city" label={tr.city} error={errors.city?.message}><Input id="bd-city" autoComplete="address-level2" {...register("city")} {...a("city")} /></Field>
            <Field id="bd-postalCode" label={tr.postal} error={errors.postalCode?.message}><Input id="bd-postalCode" autoComplete="postal-code" {...register("postalCode")} {...a("postalCode")} /></Field>
          </>
        )}
        <div className="sm:col-span-2"><Button type="submit" loading={isSubmitting} disabled={!isDirty}>{tr.save}</Button></div>
      </form>
    </Card>
  );
}
