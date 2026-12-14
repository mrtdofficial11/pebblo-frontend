import { Globe, Hammer, ScanSearch, Wrench, type LucideIcon } from "lucide-react";
import { t } from "@/i18n";

export const productLinks: { to: string; label: string; desc: string; icon: LucideIcon }[] = [
  { to: "/how-it-works", label: t.nav.build, desc: t.nav.buildDesc, icon: Hammer },
  { to: "/import-and-fix", label: t.nav.importFix, desc: t.nav.importFixDesc, icon: Wrench },
  { to: "/launch-check", label: t.nav.launchCheck, desc: t.nav.launchCheckDesc, icon: ScanSearch },
  { to: "/free-check", label: t.nav.freeCheck, desc: t.nav.freeCheckDesc, icon: Globe },
];

export const mainLinks = [
  { to: "/pricing", label: t.nav.pricing },
  { to: "/blog", label: t.nav.blog },
];

export const footerColumns: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: t.footer.product,
    links: [
      { to: "/features", label: "Features" },
      { to: "/how-it-works", label: "How it works" },
      { to: "/launch-check", label: "Launch Check" },
      { to: "/free-check", label: "Free app check" },
      { to: "/import-and-fix", label: "Import & Fix" },
      { to: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: t.footer.company,
    links: [
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: t.footer.resources,
    links: [
      { to: "/blog", label: "Blog" },
      { to: "/faq", label: "FAQ" },
      { to: "/status", label: "Status" },
    ],
  },
  {
    title: t.footer.legal,
    links: [
      { to: "/legal/terms", label: "Terms" },
      { to: "/legal/privacy", label: "Privacy" },
      { to: "/legal/refunds", label: "Refunds" },
      { to: "/legal/shipping", label: "Shipping and delivery" },
      { to: "/contact?topic=abuse", label: "Report abuse" },
    ],
  },
];
