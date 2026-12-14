import { CURRENCY_LABEL, currencies } from "@/config/sales";
import { ApiError } from "@/lib/api-client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BadgeCheck, Upload } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/primitives";
import { settingsService } from "@/services";
import { isEnabled } from "@/config/flags";
import { useSession } from "@/hooks/use-session";
import { usePreferences } from "@/hooks/use-preferences";
import { useLanguage, useStrings } from "@/i18n";
import type { Profile } from "@/types";
import { useRefreshBilling } from "@/features/billing/queries";
import { Section } from "./shared";

type Tr = ReturnType<typeof useStrings>["settings"]["profile"];
const schemaFor = (tr: Tr) => z.object({
  name: z.string().trim().min(2, tr.nameError),
  email: z.string().trim().email(tr.emailError),
  language: z.enum(["en", "hi"]),
  currency: z.enum(["INR", "USD"]),
  timeZone: z.string(),
  password: z.string().optional(),
});
type Values = z.infer<ReturnType<typeof schemaFor>>;

const zones = ["Asia/Kolkata", "Asia/Singapore", "Asia/Dubai", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Australia/Sydney"];

function PasswordForm() {
  const tr = useStrings().settings.profile;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = current.length > 0 && next.length >= 8 && next !== current;
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        setBusy(true);
        try {
          await settingsService.changePassword(current, next);
          toast.success(tr.pwChanged);
          setCurrent("");
          setNext("");
        } catch (err) {
          toast.error(err instanceof Error ? err.message : tr.pwFailed);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field id="pw-current" label={tr.current}><Input id="pw-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
      <Field id="pw-new" label={tr.next} hint={tr.nextHint} error={next && next.length < 8 ? tr.nextError : undefined}>
        <Input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <div><Button type="submit" variant="secondary" disabled={!ok} loading={busy}>{tr.change}</Button></div>
    </form>
  );
}

export function ProfileTab({ profile }: { profile: Profile }) {
  const tr = useStrings().settings.profile;
  const schema = useMemo(() => schemaFor(tr), [tr]);
  const setUser = useSession((s) => s.setUser);
  const user = useSession((s) => s.user);
  const setCurrency = usePreferences((s) => s.setCurrency);
  const setLanguage = useLanguage((s) => s.setLanguage);
  const refresh = useRefreshBilling();
  const [avatar, setAvatar] = useState<string | undefined>(profile.avatar);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: profile });
  const emailChanging = (watch("email") ?? "").trim() !== profile.email;
  useEffect(() => reset(profile), [profile, reset]);

  const onSubmit = async ({ password, ...v }: Values) => {
    const changing = v.email !== profile.email;
    if (changing && !password) return setError("password", { message: tr.emailPasswordError });
    try {
      const saved = await settingsService.saveProfile({ ...profile, ...v, avatar, emailVerified: !changing && profile.emailVerified, ...(changing ? { password } : {}) });
      if (user) setUser({ ...user, name: saved.name, email: saved.email, currency: saved.currency, emailVerified: saved.emailVerified });
      setCurrency(saved.currency);
      setLanguage(saved.language);
      refresh();
      toast.success(tr.saved);
    } catch (e) {
      // The API's message says what to fix (a wrong password, an email already in use).
      toast.error(e instanceof ApiError && e.status < 500 ? e.message : tr.failed);
    }
  };

  const onAvatar = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) return toast.error(tr.badImage);
    const reader = new FileReader();
    reader.onload = () => setAvatar(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <Section title={tr.title} description={tr.intro}>
        <div className="mb-6 flex items-center gap-4">
          {avatar ? (
            <img src={avatar} alt={tr.avatarAlt} className="size-16 rounded-full object-cover" />
          ) : (
            <span className="flex size-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground" aria-hidden>{profile.name.charAt(0)}</span>
          )}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={(e) => onAvatar(e.target.files?.[0])} />
          <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}><Upload aria-hidden /> {tr.upload}</Button>
          {avatar !== profile.avatar && <span className="text-xs text-muted-foreground">{tr.saveToKeep}</span>}
        </div>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field id="pf-name" label={tr.name} error={errors.name?.message}><Input id="pf-name" autoComplete="name" {...register("name")} aria-invalid={!!errors.name} /></Field>
          <Field id="pf-email" label={tr.email} error={errors.email?.message} hint={profile.emailVerified ? undefined : tr.unverified}>
            <div className="relative">
              <Input id="pf-email" type="email" autoComplete="email" className="pr-24" {...register("email")} aria-invalid={!!errors.email} />
              {profile.emailVerified && !emailChanging && <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs font-medium text-severity-pass"><BadgeCheck className="size-3.5" aria-hidden /> {tr.verified}</span>}
            </div>
          </Field>
          {emailChanging && (
            <Field id="pf-password" label={tr.emailPassword} hint={tr.emailPasswordHint} error={errors.password?.message}>
              <Input id="pf-password" type="password" autoComplete="current-password" {...register("password")} aria-invalid={!!errors.password} />
            </Field>
          )}
          <Field id="pf-language" label={tr.language}>
            <Select id="pf-language" {...register("language")}>
              <option value="en">{tr.english}</option>
              <option value="hi" disabled={!isEnabled("hindi")}>हिन्दी (Hindi){isEnabled("hindi") ? "" : tr.soon}</option>
            </Select>
          </Field>
          {currencies.length > 1 && (
            <Field id="pf-currency" label={tr.currency}>
              <Select id="pf-currency" {...register("currency")}>{currencies.map((c) => <option key={c} value={c}>{CURRENCY_LABEL[c]}</option>)}</Select>
            </Field>
          )}
          <Field id="pf-tz" label={tr.timeZone}>
            <Select id="pf-tz" {...register("timeZone")}>{zones.map((z) => <option key={z}>{z}</option>)}</Select>
          </Field>
          <div className="sm:col-span-2"><Button type="submit" loading={isSubmitting} disabled={!isDirty && avatar === profile.avatar}>{tr.save}</Button></div>
        </form>
      </Section>
      <Section title={tr.password}><PasswordForm /></Section>
    </div>
  );
}
