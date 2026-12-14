import { isEnabled } from "@/config/flags";
import { useMemo, useState } from "react";
import { pendingStartPath } from "@/lib/pending-start";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { authService } from "@/services";
import { useSession } from "@/hooks/use-session";
import { trackEvent } from "@/lib/analytics";
import { AuthHeading, Divider, OAuthButtons } from "./auth-parts";
import { useStrings, type Strings } from "@/i18n";
import type { User } from "@/types";

const schemaFor = (tr: Strings["auth"]) =>
  z.object({
    email: z.string().trim().email(tr.invalidEmail),
    password: z.string().min(8, tr.login.passwordShort),
  });
type Values = z.infer<ReturnType<typeof schemaFor>>;

export default function LoginPage() {
  const tr = useStrings().auth;
  const l = tr.login;
  const [show, setShow] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<string | null>(null);
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const next = (useLocation().state as { from?: string } | null)?.from ?? "/app";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(useMemo(() => schemaFor(tr), [tr])) });

  const onSubmit = async ({ email, password }: Values) => {
    setFormError(null);
    try {
      const result = await authService.login(email, password);
      if ("twoFactorChallenge" in result) return setChallenge(result.twoFactorChallenge);
      finish(result);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : l.failed);
    }
  };

  function finish(user: User) {
    trackEvent("login", { method: "email" });
    signIn(user);
    navigate(user.onboarding ? (pendingStartPath() ?? next) : "/app/onboarding", { replace: true });
  }

  if (challenge) return <CodeStep challenge={challenge} onDone={finish} onBack={() => setChallenge(null)} />;

  return (
    <>
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      <AuthHeading
        title={l.title}
        intro={
          <>
            {l.newHere}{" "}
            <Link to="/app/signup" className="font-semibold text-primary hover:underline">
              {l.createAccount}
            </Link>
          </>
        }
      />
      {isEnabled("socialSignIn") && (
        <>
          <OAuthButtons next={next} />
          <Divider />
        </>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field id="login-email" label={tr.email} error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
        </Field>
        <Field id="login-password" label={tr.password} error={errors.password?.message}>
          <div className="relative">
            <Input
              id="login-password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="pr-11"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-input text-muted-foreground hover:text-foreground"
              aria-label={show ? l.hidePassword : l.showPassword}
              aria-pressed={show}
            >
              {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
        </Field>
        <div className="flex justify-end">
          <Link to="/app/forgot-password" className="text-sm font-medium text-primary hover:underline">
            {l.forgot}
          </Link>
        </div>
        {formError && (
          <p role="alert" className="rounded-input bg-severity-critical/10 p-3 text-sm text-severity-critical">
            {formError}
          </p>
        )}
        <Button type="submit" className="w-full" loading={isSubmitting}>
          {l.submit}
        </Button>
      </form>
    </>
  );
}

/** Second sign-in step for accounts with two-factor on. */
function CodeStep({ challenge, onDone, onBack }: { challenge: string; onDone: (u: User) => void; onBack: () => void }) {
  const l = useStrings().auth.login;
  const [recovery, setRecovery] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = recovery ? code.replace(/[^a-z0-9]/gi, "").length === 10 : code.length === 6;

  return (
    <>
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      <AuthHeading title={l.codeTitle} intro={recovery ? l.recoveryIntro : l.codeIntro} />
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ready) return;
          setBusy(true);
          setError(null);
          try {
            onDone(await authService.loginTwoFactor(challenge, code.trim()));
          } catch (err) {
            setError(err instanceof Error ? err.message : l.failed);
            setCode("");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field id="login-code" label={recovery ? l.recoveryLabel : l.codeLabel} error={error ?? undefined}>
          {recovery ? (
            <Input id="login-code" autoComplete="off" autoFocus spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} className="font-mono" placeholder="xxxxx-xxxxx" />
          ) : (
            <Input
              id="login-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="font-mono tracking-widest"
            />
          )}
        </Field>
        <Button type="submit" className="w-full" disabled={!ready} loading={busy}>
          {l.verify}
        </Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="font-medium text-primary hover:underline" onClick={() => (setRecovery((r) => !r), setCode(""), setError(null))}>
            {recovery ? l.useApp : l.useRecovery}
          </button>
          <button type="button" className="text-muted-foreground hover:underline" onClick={onBack}>
            {l.back}
          </button>
        </div>
      </form>
    </>
  );
}
