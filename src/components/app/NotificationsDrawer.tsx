import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { isToday, isYesterday, parseISO } from "date-fns";
import { Bell, Check, CreditCard, GitPullRequest, Globe, Megaphone, ScanSearch, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, Tabs, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { useNotifications, keys } from "@/features/app/queries";
import { activityService } from "@/services";
import { useStrings } from "@/i18n";
import { formatDate, timeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types";

function iconFor(n: AppNotification): LucideIcon {
  if (n.href.includes("/check") || /launch check/i.test(n.text)) return ScanSearch;
  if (/pull request|merge request/i.test(n.text)) return GitPullRequest;
  if (n.href.includes("billing")) return CreditCard;
  if (/live/i.test(n.text)) return Globe;
  return Megaphone;
}

function dayLabel(iso: string, tr: { today: string; yesterday: string }) {
  const d = parseISO(iso);
  return isToday(d) ? tr.today : isYesterday(d) ? tr.yesterday : formatDate(iso);
}

/** Bell button plus a right-side drawer: All / Unread, grouped by day, deep links. */
export function NotificationsDrawer() {
  const s = useStrings();
  const tr = s.shell.notifications;
  const qc = useQueryClient();
  const { data = [] } = useNotifications();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const unread = data.filter((n) => !n.read);
  const list = tab === "unread" ? unread : data;

  const groups = useMemo(() => {
    const map = new Map<string, AppNotification[]>();
    [...list].sort((a, b) => b.at.localeCompare(a.at)).forEach((n) => {
      const k = dayLabel(n.at, tr);
      map.set(k, [...(map.get(k) ?? []), n]);
    });
    return [...map.entries()];
  }, [list, tr]);

  const markRead = async (ids: string[]) => {
    qc.setQueryData<AppNotification[]>(keys.notifications, (cur) => cur?.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    await activityService.markRead(ids);
    qc.invalidateQueries({ queryKey: keys.notifications });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative flex size-10 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={unread.length ? tr.unreadCount(s.app.notifications, unread.length) : s.app.notifications}
        aria-haspopup="dialog"
      >
        <Bell className="size-5" aria-hidden />
        {unread.length > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-severity-critical ring-2 ring-background" aria-hidden />}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent side="right" className="flex w-full max-w-md flex-col p-0" aria-describedby={undefined}>
          <div className="border-b p-5 pr-12">
            <DialogTitle>{s.app.notifications}</DialogTitle>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Tabs value={tab} onValueChange={(v) => setTab(v as "all" | "unread")}>
                <TabsList aria-label={tr.filter}>
                  <TabsTrigger value="all">{tr.all}</TabsTrigger>
                  <TabsTrigger value="unread">{tr.unread(unread.length)}</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button size="sm" variant="ghost" disabled={!unread.length} onClick={() => markRead(unread.map((n) => n.id))}>
                <Check aria-hidden /> {s.app.markAllRead}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3" aria-live="polite">
            {groups.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <Bell className="size-8 text-muted-foreground" aria-hidden />
                <p className="mt-3 font-medium">{s.app.allCaughtUp}</p>
                <p className="text-sm text-muted-foreground">{tab === "unread" ? tr.noUnread : tr.empty}</p>
              </div>
            ) : (
              groups.map(([label, items]) => (
                <section key={label} className="mb-4">
                  <h3 className="px-2 pb-1 text-xs font-semibold text-muted-foreground">{label}</h3>
                  <ul>
                    {items.map((n) => {
                      const Icon = iconFor(n);
                      return (
                        <li key={n.id} className={cn("group flex items-start gap-3 rounded-input p-2 hover:bg-muted", !n.read && "bg-primary/5")}>
                          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted"><Icon className="size-4" aria-hidden /></span>
                          <Link to={n.href} onClick={() => (setOpen(false), !n.read && markRead([n.id]))} className="min-w-0 flex-1 text-sm">
                            <span className={cn("block", !n.read && "font-semibold")}>{n.text}</span>
                            <span className="text-xs text-muted-foreground">{timeAgo(n.at)}</span>
                            {!n.read && <span className="sr-only">{tr.unreadMark}</span>}
                          </Link>
                          {!n.read && (
                            <button type="button" onClick={() => markRead([n.id])} className="mt-1 rounded-full p-1 text-muted-foreground hover:bg-background hover:text-foreground" aria-label={tr.markRead(n.text)}>
                              <span className="block size-2 rounded-full bg-primary" aria-hidden />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
