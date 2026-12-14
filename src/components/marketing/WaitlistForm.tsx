import { useId, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";
import { marketingService } from "@/services/marketing.service";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";

// Plain check, so the marketing pages don't load a form library for one field.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function WaitlistForm({ className, source }: { className?: string; source: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [website, setWebsite] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFailed(false);
    if (!EMAIL_RE.test(email.trim())) return setError(t.waitlist.error);
    setError(null);
    setSending(true);
    try {
      await marketingService.joinWaitlist(email.trim(), { source, ...(website ? { website } : {}) });
      trackEvent("waitlist_submit", { source });
      setDone(true);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <p role="status" className={cn("flex items-center gap-2 text-sm font-medium text-severity-pass", className)}>
        <CheckCircle2 className="size-4" aria-hidden /> {t.waitlist.success}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn("relative space-y-2", className)}>
      <label htmlFor={id} className="sr-only">
        {t.waitlist.label}
      </label>
      {/* Hidden from people and screen readers; bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" value={website} onChange={(e) => setWebsite(e.target.value)} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          type="email"
          autoComplete="email"
          placeholder={t.waitlist.placeholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <Button type="submit" loading={sending} className="shrink-0">
          {t.waitlist.submit}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-severity-critical">
          {error}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-xs font-medium text-severity-critical">
          {t.forms.tryAgain}
        </p>
      )}
    </form>
  );
}
