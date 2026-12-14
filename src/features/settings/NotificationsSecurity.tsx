import { isEnabled } from "@/config/flags";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Laptop, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Badge, Field, Input } from "@/components/ui/primitives";
import { settingsService } from "@/services";
import { billingKeys, useRefreshBilling } from "@/features/billing/queries";
import { timeAgo } from "@/lib/date";
import type { AccountDb } from "@/mocks/account/db";
import type { ActiveSession, LoginEvent, NotificationPrefs, NotifyChannel, NotifyEvent } from "@/types";
import { Section, Toggle } from "./shared";
import { useStrings } from "@/i18n";

const eventIds: NotifyEvent[] = ["scan_finished", "rescan_drop", "fix_pr", "credits_low", "product_news"];
const channelIds: NotifyChannel[] = ["inApp", "email", "whatsapp", "slack"];

/** Toggles save immediately with an optimistic update and roll back on error. */
export function NotificationsTab({ prefs, slack }: { prefs: NotificationPrefs; slack?: { connected: boolean; account?: string } }) {
  const tr = useStrings().settingsTeam.notify;
  const events = eventIds.map((id) => ({ id, label: tr.events[id] }));
  const channels = channelIds.map((id) => ({ id, label: tr.channels[id] }));
  // Slack only shows once it is connected in Integrations.
  const shown = channels.filter((c) => (c.id !== "slack" || (slack?.connected && isEnabled("moreIntegrations"))) && (c.id !== "whatsapp" || isEnabled("whatsapp")));
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: settingsService.saveNotificationPrefs,
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: billingKeys.settings });
      const prev = qc.getQueryData<AccountDb>(billingKeys.settings);
      if (prev) qc.setQueryData<AccountDb>(billingKeys.settings, { ...prev, notificationPrefs: next });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(billingKeys.settings, ctx?.prev);
      toast.error(tr.failed);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: billingKeys.settings }),
  });
  const set = (e: NotifyEvent, c: NotifyChannel, v: boolean) => save.mutate({ ...prefs, [e]: { ...prefs[e], [c]: v } });

  return (
    <Section title={tr.title} description={tr.intro}>
      <div className="relative -mx-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-6 py-2 font-medium">{tr.event}</th>
              {shown.map((c) => <th key={c.id} scope="col" className="px-3 py-2 text-center font-medium">{c.label}{c.id === "whatsapp" && <span className="block font-normal">{tr.placeholder}</span>}</th>)}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t">
                <th scope="row" className="px-6 py-3 text-left font-normal">{e.label}</th>
                {shown.map((c) => (
                  <td key={c.id} className="px-3 py-3 text-center">
                    <Toggle checked={prefs[e.id][c.id]} onChange={(v) => set(e.id, c.id, v)} label={tr.by(e.label, c.label)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {slack?.connected ? (
          <>{tr.slackTo(slack.account ?? "")}<Link to="/app/settings?tab=integrations" className="text-primary hover:underline">{tr.integrations}</Link>.</>
        ) : (
          <>{tr.wantSlack}<Link to="/app/settings?tab=integrations" className="font-medium text-primary hover:underline">{tr.connectSlack}</Link>.</>
        )}
      </p>
    </Section>
  );
}

/** Two-factor sign-in: password → QR code and first code → recovery codes (shown once). When on: new codes, or turn off. */
function TwoFactor({ enabled, codesLeft }: { enabled: boolean; codesLeft: number }) {
  const tr = useStrings().settingsTeam.security;
  const refresh = useRefreshBilling();
  const [step, setStep] = useState<"idle" | "password" | "scan">("idle");
  const [password, setPassword] = useState("");
  const [secret, setSecret] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [asking, setAsking] = useState<"off" | "renew" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : tr.badCode);
    } finally {
      setBusy(false);
    }
  };
  const reset = () => (setStep("idle"), setPassword(""), setCode(""), setSecret(null), setError(undefined));

  if (codes) return <RecoveryCodes codes={codes} onDone={() => (setCodes(null), refresh())} />;

  if (enabled) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm">
            <ShieldCheck className="size-5 text-severity-pass" aria-hidden /> {tr.on} {tr.codesLeft(codesLeft)} {codesLeft <= 3 && <span className="font-medium text-severity-medium">{tr.codesLow}</span>}
          </p>
          {!asking && (
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setAsking("renew")}>{tr.newCodes}</Button>
              <Button variant="secondary" size="sm" onClick={() => setAsking("off")}>{tr.turnOff}</Button>
            </div>
          )}
        </div>
        {asking && (
          <form
            className="space-y-3 rounded-card border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                if (asking === "off") {
                  await settingsService.disableTwoFactor(code.trim());
                  toast.success(tr.offDone);
                  refresh();
                } else {
                  setCodes((await settingsService.renewRecoveryCodes(code.trim())).recoveryCodes);
                }
                setAsking(null);
                setCode("");
              });
            }}
          >
            {asking === "off" && <p className="text-sm font-medium">{tr.offTitle} <span className="font-normal text-muted-foreground">{tr.offBody}</span></p>}
            <Field id="tfa-confirm" label={tr.codePrompt} error={error}>
              <Input id="tfa-confirm" autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value)} className="w-52 font-mono" />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={code.trim().length < 6} loading={busy} className={asking === "off" ? "bg-severity-critical hover:bg-severity-critical/90" : undefined}>
                {asking === "off" ? tr.offAction : tr.newCodesAction}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => (setAsking(null), setCode(""), setError(undefined))}>{tr.cancel}</Button>
            </div>
          </form>
        )}
      </div>
    );
  }

  if (step === "idle") return <Button onClick={() => setStep("password")}>{tr.setUp}</Button>;

  if (step === "password" || !secret) {
    return (
      <form
        className="max-w-sm space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            setSecret(await settingsService.startTwoFactor(password));
            setPassword("");
            setStep("scan");
          });
        }}
      >
        <p className="text-sm">{tr.passwordStep}</p>
        <Field id="tfa-password" label={tr.password} error={error}>
          <Input id="tfa-password" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <div className="flex gap-2"><Button type="submit" disabled={!password} loading={busy}>{tr.next}</Button><Button type="button" variant="ghost" onClick={reset}>{tr.cancel}</Button></div>
      </form>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[auto_1fr]">
      <div className="space-y-2">
        <div className="w-fit rounded-input bg-white p-3"><QRCodeSVG value={secret.otpauthUrl} size={160} aria-label={tr.qr} /></div>
        <p className="max-w-[184px] text-xs text-muted-foreground">{tr.manual}</p>
        <code className="block max-w-[184px] break-all rounded-input bg-muted px-2 py-1 font-mono text-xs">{secret.secret.replace(/(.{4})/g, "$1 ").trim()}</code>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const { recoveryCodes } = await settingsService.enableTwoFactor(code);
            toast.success(tr.onDone);
            reset();
            setCodes(recoveryCodes);
          });
        }}
      >
        <p className="text-sm">{tr.scan}</p>
        <Field id="tfa-code" label={tr.code} error={error}><Input id="tfa-code" inputMode="numeric" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="w-40 font-mono tracking-widest" autoComplete="one-time-code" /></Field>
        <div className="flex gap-2"><Button type="submit" disabled={code.length !== 6} loading={busy}>{tr.turnOn}</Button><Button type="button" variant="ghost" onClick={reset}>{tr.cancel}</Button></div>
      </form>
    </div>
  );
}

/** Shown once, right after the codes are made. */
function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const tr = useStrings().settingsTeam.security;
  const text = `Pebblo recovery codes\nEach code signs you in once.\n\n${codes.join("\n")}\n`;
  return (
    <div className="space-y-4 rounded-card border border-severity-medium/40 bg-severity-medium/5 p-5">
      <div>
        <h3 className="font-semibold">{tr.saveTitle}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{tr.saveBody}</p>
      </div>
      <ul className="grid w-fit grid-cols-2 gap-x-8 gap-y-1 font-mono text-sm" aria-label={tr.saveTitle}>
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success(tr.copied))}>{tr.copy}</Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
            Object.assign(document.createElement("a"), { href: url, download: "pebblo-recovery-codes.txt" }).click();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
          }}
        >
          {tr.download}
        </Button>
        <Button size="sm" onClick={onDone}>{tr.saved}</Button>
      </div>
    </div>
  );
}

export function SecurityTab({ twoFactor, codesLeft = 0, sessions, logins }: { twoFactor: boolean; codesLeft?: number; sessions: ActiveSession[]; logins: LoginEvent[] }) {
  const tr = useStrings().settingsTeam.security;
  const refresh = useRefreshBilling();
  return (
    <div className="space-y-6">
      <Section title={tr.tfaTitle} description={tr.tfaIntro}><TwoFactor enabled={twoFactor} codesLeft={codesLeft} /></Section>
      <Section title={tr.sessions}>
        <ul className="divide-y">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <Laptop className="size-4 text-muted-foreground" aria-hidden />
              <span className="flex-1">{s.device} · {s.location} · {s.current ? tr.thisDevice : tr.activeAgo(timeAgo(s.lastActive))}</span>
              {s.current ? <Badge tone="primary">{tr.current}</Badge> : <Button size="sm" variant="ghost" onClick={async () => (await settingsService.signOutSession(s.id), refresh(), toast.success(tr.signedOut(s.device)))}>{tr.signOut}</Button>}
            </li>
          ))}
        </ul>
      </Section>
      <Section title={tr.history}>
        <ul className="divide-y text-sm">
          {logins.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
              {l.result === "success" ? <CheckCircle2 className="size-4 text-severity-pass" aria-label={tr.ok} /> : <XCircle className="size-4 text-severity-critical" aria-label={tr.bad} />}
              <span className="flex-1">{l.result === "success" ? tr.signedIn : tr.failedSignIn} · {l.device} · {l.location}</span>
              <span className="text-muted-foreground">{timeAgo(l.at)}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
