import { isEnabled } from "@/config/flags";
import { useSearchParams } from "react-router-dom";
import { Bell, KeyRound, Palette, Plug, ShieldCheck, TriangleAlert, User, Users, type LucideIcon } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Select, Skeleton } from "@/components/ui/primitives";
import { ErrorState, PageHeader } from "@/components/app/states";
import { useSettings } from "@/features/billing/queries";
import { cn } from "@/lib/utils";
import { ProfileTab } from "./ProfileTab";
import { TeamTab } from "./TeamTab";
import { IntegrationsTab, SecretsTab } from "./IntegrationsSecrets";
import { NotificationsTab, SecurityTab } from "./NotificationsSecurity";
import { AppearanceTab, DangerTab } from "./AppearanceDanger";
import { useStrings } from "@/i18n";

type TabId = "profile" | "team" | "integrations" | "secrets" | "notifications" | "security" | "appearance" | "danger";
const tabIcons: { id: TabId; icon: LucideIcon }[] = [
  { id: "profile", icon: User },
  { id: "team", icon: Users },
  { id: "integrations", icon: Plug },
  ...(isEnabled("projectSecrets") ? [{ id: "secrets" as const, icon: KeyRound }] : []),
  { id: "notifications", icon: Bell },
  { id: "security", icon: ShieldCheck },
  { id: "appearance", icon: Palette },
  { id: "danger", icon: TriangleAlert },
];

export default function SettingsPage() {
  const tr = useStrings().settings;
  const tabs = tabIcons.map((t) => ({ ...t, label: tr.tabs[t.id] }));
  const [params, setParams] = useSearchParams();
  const tab = tabs.some((t) => t.id === params.get("tab")) ? params.get("tab")! : "profile";
  const setTab = (id: string) => setParams({ tab: id }, { replace: true });
  const { data, isPending, isError, refetch } = useSettings();

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader title={tr.title} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="md:hidden">
          <label htmlFor="settings-tab" className="sr-only">{tr.sectionLabel}</label>
          <Select id="settings-tab" value={tab} onChange={(e) => setTab(e.target.value)}>
            {tabs.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </Select>
        </div>
        <nav aria-label={tr.sectionsLabel} className="hidden md:block">
          <ul className="sticky top-20 space-y-1" role="tablist" aria-orientation="vertical">
            {tabs.map(({ id, label, icon: Icon }) => (
              <li key={id} role="presentation">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex h-10 w-full items-center gap-2.5 rounded-input px-3 text-left text-sm font-medium",
                    tab === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    id === "danger" && tab !== id && "text-severity-critical/80",
                  )}
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div role="tabpanel" aria-label={tabs.find((t) => t.id === tab)?.label} className="min-w-0">
          {isPending ? (
            <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-72" /></div>
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : (
            <>
              {tab === "profile" && <ProfileTab profile={data.profile} />}
              {tab === "team" && <TeamTab workspaceName={data.workspaceName} members={data.members} />}
              {tab === "integrations" && <IntegrationsTab integrations={data.integrations} />}
              {tab === "secrets" && <SecretsTab envVars={data.envVars} />}
              {tab === "notifications" && <NotificationsTab prefs={data.notificationPrefs} slack={data.integrations.find((i) => i.id === "slack")} />}
              {tab === "security" && <SecurityTab twoFactor={data.twoFactor} codesLeft={data.recoveryCodesLeft ?? 0} sessions={data.sessions} logins={data.logins} />}
              {tab === "appearance" && <AppearanceTab />}
              {tab === "danger" && <DangerTab workspaceName={data.workspaceName} isOwner={(data.members.find((m) => m.email === data.profile.email)?.role ?? "owner") === "owner"} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
