import { useState } from "react";
import { NavLink } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/overlays";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";
import { mobileMore, mobileTabs } from "./nav";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
    isActive ? "text-primary" : "text-muted-foreground",
  );

/** Bottom tab bar on phones: 4 destinations plus a "More" sheet. */
export function MobileTabBar() {
  const [more, setMore] = useState(false);
  const s = useStrings();
  return (
    <>
      <nav
        aria-label={s.shell.sidebar.nav}
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {mobileTabs.map(({ to, key, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            <Icon className="size-5" aria-hidden />
            {s.appNav[key]}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMore(true)}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          aria-haspopup="dialog"
        >
          <MoreHorizontal className="size-5" aria-hidden />
          {s.appNav.more}
        </button>
      </nav>
      <Dialog open={more} onOpenChange={setMore}>
        <DialogContent aria-describedby={undefined} className="top-auto bottom-0 translate-y-0 rounded-b-none sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-b-card">
          <DialogTitle>{s.appNav.more}</DialogTitle>
          <ul className="mt-4 grid grid-cols-3 gap-2">
            {mobileMore.map(({ to, key, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setMore(false)}
                  className="flex flex-col items-center gap-2 rounded-card border p-4 text-center text-xs font-medium hover:bg-muted"
                >
                  <Icon className="size-5 text-primary" aria-hidden />
                  {s.appNav[key]}
                </NavLink>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
