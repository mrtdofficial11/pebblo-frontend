import { ApiError } from "@/lib/api-client";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Clock, Mail } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Textarea } from "@/components/ui/primitives";
import { PageHero, Section } from "@/components/marketing/basics";
import { marketingService } from "@/services/marketing.service";
import { site } from "@/config/site";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  message: z.string().trim().min(10, "Write at least 10 characters.").max(5000, "Keep it under 5,000 characters."),
  /** Hidden field that only bots fill in. */
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export default function ContactPage() {
  // /contact?topic=abuse: reports of published sites that phish, scam or break the law.
  const abuse = useSearchParams()[0].get("topic") === "abuse";
  const [ticket, setTicket] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | false>(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: abuse ? { message: "Site address: \nWhat is wrong: " } : {} });

  const onSubmit = async (v: Values) => {
    setFailed(false);
    try {
      const res = await marketingService.sendContact(abuse ? { ...v, message: `[Abuse report]\n${v.message}` } : v);
      trackEvent("contact_submit");
      setTicket(res.ticketId);
    } catch (e) {
      // Show the server's own message for limits and checks (it is written for people).
      setFailed(e instanceof ApiError && e.status !== 0 && e.status < 500 ? e.message : t.forms.tryAgain);
    }
  };

  const a11y = (k: keyof Values) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `c-${k}-error` : undefined });

  return (
    <>
      <Seo title="Contact | Pebblo" description="Write to the Pebblo team about your app, pricing or a custom need. We reply within one working day." />
      {abuse ? (
        <PageHero eyebrow="Report abuse" title="Report a site" intro="Seen an app published with Pebblo that phishes, scams, spreads malware or breaks the law? Give its address and what is wrong. We review every report and take down sites that break our terms." />
      ) : (
        <PageHero eyebrow="Contact" title="Talk to us" intro="Questions about your app, pricing or something custom? A person reads every message." />
      )}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_320px]">
          <Card className="p-6 sm:p-8">
            {ticket ? (
              <div role="status" className="py-8 text-center">
                <CheckCircle2 className="mx-auto size-10 text-severity-pass" aria-hidden />
                <h2 className="mt-3 text-xl font-semibold">Message sent</h2>
                <p className="mt-2 text-muted-foreground">
                  {site.supportResponse} Reference: {ticket}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative space-y-5">
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" {...register("website")} />
                <Field id="c-name" label="Your name" error={errors.name?.message}>
                  <Input id="c-name" autoComplete="name" {...register("name")} {...a11y("name")} />
                </Field>
                <Field id="c-email" label="Email" error={errors.email?.message}>
                  <Input id="c-email" type="email" autoComplete="email" {...register("email")} {...a11y("email")} />
                </Field>
                <Field id="c-message" label="Message" error={errors.message?.message}>
                  <Textarea id="c-message" rows={6} {...register("message")} {...a11y("message")} />
                </Field>
                {failed && (
                  <p role="alert" className="text-sm font-medium text-severity-critical">
                    {failed}
                  </p>
                )}
                <Button type="submit" loading={isSubmitting}>
                  {isSubmitting ? t.forms.sending : "Send message"}
                </Button>
              </form>
            )}
          </Card>
          <div className="space-y-4">
            <Card className="p-5">
              <Mail className="size-5 text-primary" aria-hidden />
              <p className="mt-2 font-semibold">Email</p>
              <a href={`mailto:${site.email}`} className="text-sm text-primary hover:underline">
                {site.email}
              </a>
            </Card>
            <Card className="p-5">
              <Clock className="size-5 text-primary" aria-hidden />
              <p className="mt-2 font-semibold">Response time</p>
              <p className="text-sm text-muted-foreground">{site.supportResponse}</p>
            </Card>
          </div>
        </div>
      </Section>
    </>
  );
}
