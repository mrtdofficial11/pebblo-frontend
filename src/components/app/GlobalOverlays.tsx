import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clock, MailCheck, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { useAppUi } from "@/hooks/use-app-ui";
import { useSession } from "@/hooks/use-session";
import { useStrings, type Strings } from "@/i18n";

const shortcuts: { keys: string[]; label: keyof Strings["shell"]["shortcuts"] }[] = [
  { keys: ["Ctrl / ⌘", "K"], label: "palette" },
  { keys: ["?"], label: "show" },
  { keys: ["Esc"], label: "close" },
  { keys: ["↑", "↓"], label: "move" },
  { keys: ["Enter"], label: "run" },
];

/** Registers Cmd/Ctrl+K and "?" for the app. */
export function useGlobalShortcuts() {
  const { setPaletteOpen, setShortcutsOpen } = useAppUi();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!useAppUi.getState().paletteOpen);
      } else if (e.key === "?" && !typing) {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaletteOpen, setShortcutsOpen]);
}

export function ShortcutsDialog() {
  const { shortcutsOpen, setShortcutsOpen } = useAppUi();
  const tr = useStrings().shell.shortcuts;
  return (
    <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{tr.title}</DialogTitle>
        <ul className="mt-4 divide-y">
          {shortcuts.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-4 py-3 text-sm">
              {tr[s.label]}
              <span className="flex gap-1">
                {s.keys.map((k) => (
                  <kbd key={k} className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Shown when the dev switch (or a real 401 later) ends the session. */
export function SessionExpiredModal() {
  const { expired, signOut, expire } = useSession();
  const tr = useStrings().shell.expired;
  const navigate = useNavigate();

  useEffect(() => {
    const onExpire = () => expire();
    window.addEventListener("sr-session-expired", onExpire);
    return () => window.removeEventListener("sr-session-expired", onExpire);
  }, [expire]);

  const login = () => {
    signOut();
    navigate("/app/login", { replace: true, state: { from: window.location.pathname } });
  };

  return (
    <Dialog open={expired} onOpenChange={() => undefined}>
      <DialogContent onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()} className="[&>button:last-child]:hidden">
        <Clock className="size-8 text-severity-medium" aria-hidden />
        <DialogTitle className="mt-3">{tr.title}</DialogTitle>
        <DialogDescription className="mt-1">{tr.body}</DialogDescription>
        <Button className="mt-6 w-full" onClick={login}>
          {tr.login}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** Until the email is confirmed the API refuses most changes, so say why and where to fix it. */
export function VerifyEmailBanner() {
  const unverified = useSession((s) => s.user?.emailVerified === false);
  const tr = useStrings().shell;
  if (!unverified) return null;
  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-primary/10 px-4 py-2 text-sm">
      <MailCheck className="size-4 text-primary" aria-hidden /> {tr.verifyEmail}
      <Link to="/app/verify-email" className="font-medium text-primary underline-offset-4 hover:underline">{tr.verifyEmailAction}</Link>
    </div>
  );
}

export function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const offline = useStrings().shell.offline;
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-severity-medium px-4 py-2 text-sm font-medium text-white">
      <WifiOff className="size-4" aria-hidden /> {offline}
    </div>
  );
}
