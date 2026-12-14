import { Link } from "react-router-dom";
import { AtSign, Mail, MessageCircle, Rss } from "lucide-react";
import { Logo } from "./Logo";
import { footerColumns } from "./nav-links";
import { WaitlistForm } from "@/components/marketing/WaitlistForm";
import { site } from "@/config/site";
import { t } from "@/i18n";

/** Social links. Ones still set to "#" are placeholders and are not shown: put real profile URLs here before launch. */
const allSocials = [
  { label: "X", icon: AtSign, href: "#" },
  { label: "Community", icon: MessageCircle, href: "#" },
  { label: "Blog feed", icon: Rss, href: "/blog" },
  { label: "Email us", icon: Mail, href: `mailto:${site.email}` },
];
const socials = allSocials.filter((s) => s.href !== "#");

export function Footer() {
  return (
    <footer className="border-t bg-surface">
      <div className="container grid gap-10 py-14 lg:grid-cols-[1.2fr_2fr]">
        <div className="space-y-5">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            Build apps with AI, bring the ones you already made, and get them secure and ready for real customers.
          </p>
          <div>
            <h2 className="mb-2 text-sm font-semibold">{t.footer.waitlistTitle}</h2>
            <WaitlistForm source="footer" className="max-w-md" />
          </div>
          <ul className="flex gap-2">
            {socials.map(({ label, icon: Icon, href }) => (
              <li key={label}>
                <a
                  href={href}
                  aria-label={label}
                  className="flex size-10 items-center justify-center rounded-input border text-muted-foreground hover:text-foreground"
                >
                  <Icon className="size-4" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-3 text-sm font-semibold">{col.title}</h2>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-muted-foreground hover:text-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t">
        <div className="container flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>{t.footer.madeIn}</p>
          <p>
            © {new Date().getFullYear()} {site.name}. {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
