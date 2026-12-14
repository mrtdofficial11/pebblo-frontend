import { isEnabled } from "@/config/flags";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { authService } from "@/services";
import { useSession } from "@/hooks/use-session";
import { trackEvent } from "@/lib/analytics";
import { AuthHeading, Divider, OAuthButtons, PasswordStrength } from "./auth-parts";
import { useStrings, type Strings } from "@/i18n";

const schemaFor = (tr: Strings["auth"]) =>
  z.object({
    name: z.string().trim().min(2, tr.signup.nameRequired),
    email: z.string().trim().email(tr.invalidEmail),
    password: z.string().min(8, tr.signup.passwordShort),
    terms: z.literal(true, { message: tr.signup.acceptTerms }),
  });
type Values = z.infer<ReturnType<typeof schemaFor>>;

export default function SignupPage() {
  const tr = useStrings().auth;
  const l = tr.signup;
  const [formError, setFormError] = useState<string | null>(null);
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(useMemo(() => schemaFor(tr), [tr])) });

  const onSubmit = async ({ name, email, password }: Values) => {
    setFormError(null);
    try {
      const user = await authService.signup({ name, email, password });
      trackEvent("signup", { method: "email" });
      signIn(user);
      navigate("/app/verify-email", { replace: true, state: { email } });
    } catch {
      setFormError(l.failed);
    }
  };

  const a11y = (k: keyof Values) => ({
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `su-${k}-error` : undefined,
  });

  return (
    <>
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      <AuthHeading
        title={l.title}
        intro={
          <>
            {l.haveOne}{" "}
            <Link to="/app/login" className="font-semibold text-primary hover:underline">
              {l.login}
            </Link>
          </>
        }
      />
      {isEnabled("socialSignIn") && (
        <>
          <OAuthButtons next="/app/onboarding" />
          <Divider />
        </>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field id="su-name" label={l.name} error={errors.name?.message}>
          <Input id="su-name" autoComplete="name" {...register("name")} {...a11y("name")} />
        </Field>
        <Field id="su-email" label={tr.email} error={errors.email?.message}>
          <Input id="su-email" type="email" autoComplete="email" {...register("email")} {...a11y("email")} />
        </Field>
        <Field id="su-password" label={tr.password} error={errors.password?.message}>
          <Input id="su-password" type="password" autoComplete="new-password" {...register("password")} {...a11y("password")} />
        </Field>
        <PasswordStrength password={watch("password") ?? ""} />
        <div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-[hsl(var(--primary))]" {...register("terms")} {...a11y("terms")} />
            <span>
              {l.agree}{" "}
              <a href="/legal/terms" target="_blank" className="font-medium text-primary hover:underline">
                {l.terms}
              </a>{" "}
              {l.and}{" "}
              <a href="/legal/privacy" target="_blank" className="font-medium text-primary hover:underline">
                {l.privacy}
              </a>
              .
            </span>
          </label>
          {errors.terms && (
            <p id="su-terms-error" role="alert" className="mt-1 text-xs font-medium text-severity-critical">
              {errors.terms.message}
            </p>
          )}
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
