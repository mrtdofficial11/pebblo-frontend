import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip } from "@/components/ui/menus";
import { useAppUi } from "@/hooks/use-app-ui";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";
import { newAppItem, primaryNav, secondaryNav, staffNav, type NavItem } from "./nav";
import { useSession } from "@/hooks/use-session";

function Item({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const { to, icon: Icon, end } = item;
  const label = useStrings().appNav[item.key];
  const link = (
    <NavLink
      to={to}
      end={end}
      aria-label={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          "flex h-10 items-center gap-3 rounded-input px-3 text-sm font-medium transition-colors",
          collapsed && "justify-center px-0",
          isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  );
  return collapsed ? (
    <Tooltip content={label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

export function Sidebar() {
  const staff = useSession((x) => x.user?.staff);
  const { sidebarCollapsed: collapsed, toggleSidebar } = useAppUi();
  const s = useStrings();
  const NewIcon = newAppItem.icon;

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-background transition-[width] duration-200 md:flex",
        collapsed ? "w-[68px]" : "w-60",
      )}
    >
      {/* The toggle lives at the top so it is always on screen, even on short windows. */}
      <div className={cn("flex h-14 items-center gap-2 px-4", collapsed && "justify-center px-0")}>
        {!collapsed && (
          <NavLink to="/app" className="flex flex-1 items-center gap-2 rounded-input font-bold" aria-label={s.shell.sidebar.home}>
            <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
              <rect width="32" height="32" rx="8" className="fill-primary" />
              <path d="M9 20l7-11 7 11h-4.5L16 16l-2.5 4z" fill="#fff" />
              <circle cx="16" cy="24" r="2" className="fill-accent" />
            </svg>
            <span>Pebblo</span>
          </NavLink>
        )}
        <Tooltip content={collapsed ? s.shell.sidebar.expand : s.shell.sidebar.collapse} side="right">
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex size-9 shrink-0 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={collapsed ? s.shell.sidebar.expand : s.shell.sidebar.collapse}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" aria-hidden /> : <PanelLeftClose className="size-[18px]" aria-hidden />}
          </button>
        </Tooltip>
      </div>

      <nav aria-label={s.shell.sidebar.nav} className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
        <NavLink
          to={newAppItem.to}
          aria-label={collapsed ? s.appNav.newApp : undefined}
          title={collapsed ? s.appNav.newApp : undefined}
          className="mb-2 flex h-10 items-center justify-center gap-2 rounded-input bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
        >
          <NewIcon className="size-4" aria-hidden />
          {!collapsed && s.appNav.newApp}
        </NavLink>
        {primaryNav.map((i) => (
          <Item key={i.to} item={i} collapsed={collapsed} />
        ))}
        <div className="mt-auto space-y-1 border-t pt-3">
          {[...(staff ? staffNav : []), ...secondaryNav].map((i) => (
            <Item key={i.to} item={i} collapsed={collapsed} />
          ))}
        </div>
      </nav>
    </aside>
  );
}
