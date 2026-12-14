import { useState } from "react";
import { pendingStartPath } from "@/lib/pending-start";
import { useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { authService, type OAuthProvider } from "@/services";
import { useSession } from "@/hooks/use-session";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

/** "Continue with Google / GitHub" buttons. Mocked: signs in the demo user. */
export function OAuthButtons({ next = "/app" }: { next?: string }) {
  const tr = useStrings().auth;
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();

  const go = async (provider: OAuthProvider) => {
    setBusy(provider);
    try {
      const user = await authService.loginWithProvider(provider);
      trackEvent("login", { method: provider });
      signIn(user);
      navigate(user.onboarding ? (pendingStartPath() ?? next) : "/app/onboarding", { replace: true });
    } catch {
      toast.error(tr.oauthFailed);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-2">
      <Button variant="secondary" loading={busy === "google"} disabled={!!busy} onClick={() => go("google")}>
        {busy !== "google" && <GoogleMark />} {tr.google}
      </Button>
      <Button variant="secondary" loading={busy === "github"} disabled={!!busy} onClick={() => go("github")}>
        {busy !== "github" && <Github />} {tr.github}
      </Button>
    </div>
  );
}

export function Divider({ label }: { label?: string }) {
  const or = useStrings().auth.or;
  return (
    <div className="my-6 flex items-center gap-3 text-xs uppercase text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {label ?? or}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function passwordScore(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

const colors = ["bg-severity-critical", "bg-severity-critical", "bg-severity-medium", "bg-severity-low", "bg-severity-pass"];

export function PasswordStrength({ password }: { password: string }) {
  const tr = useStrings().auth;
  if (!password) return null;
  const score = passwordScore(password);
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={cn("h-1 rounded-pill", n <= score ? colors[score] : "bg-muted")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{tr.strength(tr.levels[score])}</p>
    </div>
  );
}

export function AuthHeading({ title, intro }: { title: string; intro?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {intro && <p className="mt-2 text-sm text-muted-foreground">{intro}</p>}
    </div>
  );
}
