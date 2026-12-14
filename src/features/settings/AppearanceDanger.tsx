import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Laptop, Moon, Sun } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/overlays";
import { settingsService } from "@/services";
import { usePreferences, type Theme } from "@/hooks/use-preferences";
import { useSession } from "@/hooks/use-session";
import { ConfirmDialog, Section, Toggle } from "./shared";
import { useStrings } from "@/i18n";

export function AppearanceTab() {
  const tr = useStrings().settingsMore.appearance;
  const { theme, setTheme, density, reducedMotion, setAppearance } = usePreferences();
  const save = (a: { density: typeof density; reducedMotion: boolean }) => {
    setAppearance(a);
    settingsService.saveAppearance(a).catch(() => toast.error(tr.failed));
  };
  return (
    <Section title={tr.title} description={tr.intro}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{tr.theme}</span>
          <Segmented<Theme>
            label={tr.theme}
            value={theme}
            onChange={setTheme}
            options={[
              { value: "system", label: <span className="flex items-center gap-1"><Laptop className="size-3.5" aria-hidden /> {tr.system}</span> },
              { value: "light", label: <span className="flex items-center gap-1"><Sun className="size-3.5" aria-hidden /> {tr.light}</span> },
              { value: "dark", label: <span className="flex items-center gap-1"><Moon className="size-3.5" aria-hidden /> {tr.dark}</span> },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{tr.density}</span>
          <Segmented<"comfortable" | "compact">
            label={tr.density}
            value={density}
            onChange={(d) => save({ density: d, reducedMotion })}
            options={[{ value: "comfortable", label: tr.comfortable }, { value: "compact", label: tr.compact }]}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-sm font-medium">{tr.motion}</span>
            <span className="text-xs text-muted-foreground">{tr.motionHint}</span>
          </span>
          <Toggle checked={reducedMotion} onChange={(v) => save({ density, reducedMotion: v })} label={tr.motion} />
        </div>
      </div>
    </Section>
  );
}

export function DangerTab({ workspaceName, isOwner = true }: { workspaceName: string; isOwner?: boolean }) {
  const tr = useStrings().settingsMore.danger;
  const navigate = useNavigate();
  const signOut = useSession((s) => s.signOut);
  const [dialog, setDialog] = useState<"workspace" | "account" | null>(null);
  const [exporting, setExporting] = useState(false);

  return (
    <div className="space-y-6">
      <Section title={tr.exportTitle} description={tr.exportIntro}>
        <Button
          variant="secondary"
          loading={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              const { fileName } = await settingsService.exportData();
              toast.success(tr.ready(fileName), { description: tr.readyNote });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : tr.exportFailed);
            } finally {
              setExporting(false);
            }
          }}
        >
          <Download aria-hidden /> {tr.export}
        </Button>
      </Section>
      <section className="rounded-card border border-severity-critical/40 p-6">
        <h2 className="font-semibold text-severity-critical">{tr.title}</h2>
        <div className="mt-4 divide-y">
          <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <span>
              <span className="block font-medium">{tr.deleteWorkspace}</span>
              <span className="text-sm text-muted-foreground">{isOwner ? tr.workspaceNote(workspaceName) : tr.ownerOnly}</span>
            </span>
            <Button variant="secondary" className="text-severity-critical" disabled={!isOwner} onClick={() => setDialog("workspace")}>{tr.deleteWorkspace}</Button>
          </div>
          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span>
              <span className="block font-medium">{tr.deleteAccount}</span>
              <span className="text-sm text-muted-foreground">{tr.accountNote}</span>
            </span>
            <Button variant="secondary" className="text-severity-critical" onClick={() => setDialog("account")}>{tr.deleteAccount}</Button>
          </div>
        </div>
      </section>
      <ConfirmDialog
        open={dialog === "workspace"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={tr.workspaceTitle}
        body={tr.workspaceBody}
        phrase={tr.workspacePhrase(workspaceName)}
        confirmLabel={tr.deleteWorkspace}
        onConfirm={async () => {
          try {
            await settingsService.deleteWorkspace(workspaceName);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : String(e));
            throw e;
          }
          toast.success(tr.workspaceDone);
          // The app reloads into the next workspace (a new empty one if this was the last).
          navigate("/app", { replace: true });
          window.location.reload();
        }}
      />
      <ConfirmDialog
        open={dialog === "account"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={tr.accountTitle}
        body={tr.accountBody}
        phrase={tr.accountPhrase}
        confirmLabel={tr.deleteAccount}
        onConfirm={async () => {
          await settingsService.deleteAccount();
          signOut();
          navigate("/app/signup", { replace: true });
          window.location.reload();
        }}
      />
    </div>
  );
}
