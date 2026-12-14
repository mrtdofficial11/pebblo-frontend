import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/overlays";
import { CurrencyToggle } from "./toggles";
import { mainLinks, productLinks } from "./nav-links";
import { appUrl } from "@/lib/utils";
import { t } from "@/i18n";

export function MobileDrawer() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-input hover:bg-muted"
          aria-label={t.nav.openMenu}
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent side="right" className="flex flex-col gap-6" aria-describedby={undefined}>
        <DialogTitle>Menu</DialogTitle>
        <nav aria-label="Mobile" className="flex flex-col gap-1">
          <p className="px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t.nav.product}
          </p>
          {productLinks.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex items-center gap-3 rounded-input px-3 py-3 font-medium hover:bg-muted">
              <Icon className="size-4 text-primary" aria-hidden />
              {label}
            </Link>
          ))}
          <div className="my-2 border-t" />
          {mainLinks.map((l) => (
            <Link key={l.to} to={l.to} className="rounded-input px-3 py-3 font-medium hover:bg-muted">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <CurrencyToggle />
          <Button variant="secondary" className="w-full" asChild>
            <a href={appUrl("/login")}>{t.nav.login}</a>
          </Button>
          <Button className="w-full" asChild>
            <a href={appUrl("/signup")}>{t.nav.startFree}</a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
