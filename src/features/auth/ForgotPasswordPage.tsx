import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { authService } from "@/services";
import { AuthHeading } from "./auth-parts";
import { useStrings, type Strings } from "@/i18n";

const schemaFor = (tr: Strings["auth"]) => z.object({ email: z.string().trim().email(tr.invalidEmail) });
type Values = z.infer<ReturnType<typeof schemaFor>>;

export default function ForgotPasswordPage() {
  const tr = useStrings().auth;
  const l = tr.forgot;
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(useMemo(() => schemaFor(tr), [tr])) });

  const onSubmit = async ({ email }: Values) => {
    setFailed(false);
    try {
      await authService.requestPasswordReset(email);
      setSentTo(email);
    } catch {
      setFailed(true);
    }
  };

  return (
    <>
      <Seo title={l.seoTitle} description={l.seoDesc} noindex />
      {sentTo ? (
        <div role="status">
          <MailCheck className="size-10 text-severity-pass" aria-hidden />
          <AuthHeading
            title={l.sentTitle}
            intro={l.sent(sentTo)}
          />
        </div>
      ) : (
        <>
          <AuthHeading title={l.title} intro={l.intro} />
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Field id="fp-email" label={tr.email} error={errors.email?.message}>
              <Input
                id="fp-email"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "fp-email-error" : undefined}
                {...register("email")}
              />
            </Field>
            {failed && (
              <p role="alert" className="text-sm text-severity-critical">
                {l.failed}
              </p>
            )}
            <Button type="submit" className="w-full" loading={isSubmitting}>
              {l.submit}
            </Button>
          </form>
        </>
      )}
      <Link to="/app/login" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {tr.backToLogin}
      </Link>
    </>
  );
}
