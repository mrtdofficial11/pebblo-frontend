import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { MobileDrawer } from "./MobileDrawer";
import { CurrencyToggle, ThemeToggle } from "./toggles";
import { mainLinks, productLinks } from "./nav-links";
import { appUrl, cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "rounded-input px-3 py-2 text-sm font-medium transition-colors hover:text-foreground",
    isActive ? "text-foreground" : "text-muted-foreground",
  );

function ProductMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-input px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        {t.nav.product}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-card border bg-background p-2 shadow-soft animate-in fade-in-0 zoom-in-95">
          {productLinks.map(({ to, label, desc, icon: Icon }) => (
            <Link key={to} to={to} className="flex gap-3 rounded-input p-3 hover:bg-muted">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-input bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs text-muted-foreground">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <nav aria-label="Main" className="container flex h-20 items-center gap-4">
        <Logo />
        <div className="ml-6 hidden items-center gap-1 lg:flex">
          <ProductMenu />
          {mainLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <CurrencyToggle />
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <a href={appUrl("/login")}>{t.nav.login}</a>
          </Button>
          <Button size="sm" asChild>
            <a href={appUrl("/signup")} onClick={() => trackEvent("cta_click", { cta: "nav_start_free" })}>
              {t.nav.startFree}
            </a>
          </Button>
        </div>
        <div className="ml-auto flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <MobileDrawer />
        </div>
      </nav>
    </header>
  );
}
