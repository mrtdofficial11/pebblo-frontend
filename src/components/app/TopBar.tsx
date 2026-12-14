import { Link, useNavigate } from "react-router-dom";
import { Check, ChevronsUpDown, LogOut, Search, Settings, User as UserIcon, Users } from "lucide-react";
import { ThemeToggle } from "@/components/layout/toggles";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menus";
import { useCreditLimit, useWorkspaces } from "@/features/app/queries";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { useStrings } from "@/i18n";
import { useAppUi } from "@/hooks/use-app-ui";
import { useSession } from "@/hooks/use-session";
import { authService } from "@/services";
import { cn } from "@/lib/utils";

function WorkspaceSwitcher() {
  const tb = useStrings().shell.topBar;
  const { data: workspaces = [] } = useWorkspaces();
  const { workspaceId, setWorkspace } = useAppUi();
  const current = workspaces.find((w) => w.id === workspaceId) ?? workspaces[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 max-w-[200px] items-center gap-2 rounded-input px-2 text-sm font-semibold hover:bg-muted">
        <span className="bg-brand-gradient flex size-6 shrink-0 items-center justify-center rounded-[6px] text-[11px] text-white" aria-hidden>
          {current?.name.charAt(0) ?? "W"}
        </span>
        <span className="hidden truncate sm:inline">{current?.name ?? tb.workspace}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="sr-only">{tb.switchWorkspace}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{tb.workspaces}</DropdownMenuLabel>
        {workspaces.map((w) => (
          <DropdownMenuItem key={w.id} onSelect={() => setWorkspace(w.id)}>
            <Users aria-hidden /> <span className="flex-1">{w.name}</span>
            {w.id === current?.id && <Check className="!text-primary" aria-label={tb.current} />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CreditsMeter() {
  const tb = useStrings().shell.topBar;
  // Respects the workspace monthly cap when one is set.
  const { left: leftOrNone, used, limit, by } = useCreditLimit();
  const data = leftOrNone !== undefined;
  const left = leftOrNone ?? 0;
  const pct = limit ? Math.min(1, used / limit) : 0;
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <Link
      to="/app/billing"
      className={cn(
        "hidden h-10 items-center gap-2 rounded-pill border px-3 text-sm font-medium hover:bg-muted sm:flex",
        pct >= 0.8 && "border-severity-medium/50 text-severity-medium",
      )}
      aria-label={data ? tb.creditsLeft(left, by === "cap") : tb.builderCredits}
    >
      <svg viewBox="0 0 20 20" className="size-5 -rotate-90" aria-hidden>
        <circle cx="10" cy="10" r={r} fill="none" strokeWidth="3" className="stroke-muted" />
        <circle cx="10" cy="10" r={r} fill="none" strokeWidth="3" stroke="currentColor" className={pct >= 0.8 ? "" : "text-primary"} strokeDasharray={c} strokeDashoffset={c * pct} strokeLinecap="round" />
      </svg>
      <span className="tabular-nums">{data ? tb.credits(left) : "…"}</span>
    </Link>
  );
}

function UserMenu() {
  const s = useStrings();
  const tb = s.shell.topBar;
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  const initials = user?.name.split(" ").map((p) => p[0]).slice(0, 2).join("") ?? "?";

  const logout = async () => {
    await authService.logout().catch(() => undefined);
    signOut();
    navigate("/app/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex size-10 items-center justify-center rounded-full" aria-label={tb.accountMenu}>
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <div className="px-2.5 py-2">
          <p className="text-sm font-semibold">{user?.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/app/settings")}>
          <UserIcon aria-hidden /> {tb.profile}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/app/settings")}>
          <Settings aria-hidden /> {tb.settings}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/app/settings")}>
          <Users aria-hidden /> {tb.switchWorkspace}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logout}>
          <LogOut aria-hidden /> {s.app.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TopBar() {
  const setPaletteOpen = useAppUi((st) => st.setPaletteOpen);
  const s = useStrings();
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur sm:px-4">
      <WorkspaceSwitcher />
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="ml-1 flex h-10 min-w-0 flex-1 items-center gap-2 rounded-input border bg-surface px-3 text-sm text-muted-foreground hover:border-primary/50 sm:max-w-sm"
        aria-label={s.shell.topBar.searchCommands}
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{s.app.search}</span>
        <kbd className="ml-auto hidden shrink-0 whitespace-nowrap rounded border bg-background px-1.5 font-mono text-[11px] sm:inline">{mac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1">
        <CreditsMeter />
        <NotificationsDrawer />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
