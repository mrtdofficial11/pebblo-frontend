import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { authService } from "@/services";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { pendingStartPath } from "@/lib/pending-start";
import { AuthHeading } from "./auth-parts";
import { useStrings } from "@/i18n";

const LENGTH = 6;
const RESEND_SECONDS = 30;

export default function VerifyEmailPage() {
  const l = useStrings().auth.verify;
  const navigate = useNavigate();
  const email = (useLocation().state as { email?: string } | null)?.email ?? useSession.getState().user?.email;
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const submit = async (code: string) => {
    setBusy(true);
    setError(null);
    try {
      await authService.verifyEmail(code);
      const u = useSession.getState().user;
      if (u) useSession.getState().setUser({ ...u, emailVerified: true });
      toast.success(l.verified);
      // Someone confirming a changed email has already been through onboarding.
      navigate(u?.onboarding ? (pendingStartPath() ?? "/app") : "/app/onboarding", { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : l.failed);
      setBusy(false);
    }
  };

  const update = (next: string[]) => {
    setDigits(next);
    if (next.every(Boolean)) void submit(next.join(""));
  };

  const onChange = (i: number, value: string) => {
    const all = value.replace(/\D/g, "");
    // Several digits at once (autofill, IME or fast input): spread them across the boxes.
    if (all.length > 1) {
      const incoming = all.length > 1 && digits[i] && all.startsWith(digits[i]) ? all.slice(1) : all;
      const next = [...digits];
      [...incoming].slice(0, LENGTH - i).forEach((d, n) => (next[i + n] = d));
      refs.current[Math.min(i + incoming.length, LENGTH - 1)]?.focus();
      update(next);
      return;
    }
    const v = all;
    const next = [...digits];
    next[i] = v;
    if (v && i < LENGTH - 1) refs.current[i + 1]?.focus();
    update(next);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    const next = Array.from({ length: LENGTH }, (_, i) => text[i] ?? "");
    refs.current[Math.min(text.length, LENGTH - 1)]?.focus();
    update(next);
  };

  const resend = async () => {
    await authService.resendVerification().catch(() => undefined);
    setWait(RESEND_SECONDS);
    toast.success(l.resent);
  };

  return (
    <>
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      <AuthHeading
        title={l.title}
        intro={l.intro(email)}
      />
      <fieldset onPaste={onPaste} disabled={busy}>
        <legend className="sr-only">{l.code}</legend>
        <div className="flex justify-between gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={d}
              onChange={(e) => onChange(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={l.digit(i + 1)}
              aria-invalid={!!error}
              autoFocus={i === 0}
              className={cn(
                "h-12 w-full min-w-0 rounded-input border bg-background text-center font-mono text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                error && "border-severity-critical",
              )}
            />
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="mt-3 text-sm text-severity-critical">
          {error}
        </p>
      )}
      <Button className="mt-6 w-full" loading={busy} disabled={!digits.every(Boolean)} onClick={() => submit(digits.join(""))}>
        {l.submit}
      </Button>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {l.notReceived}{" "}
        {wait > 0 ? (
          <span aria-live="polite">{l.resendIn(wait)}</span>
        ) : (
          <button type="button" onClick={resend} className="font-semibold text-primary hover:underline">
            {l.resend}
          </button>
        )}
      </p>
    </>
  );
}
