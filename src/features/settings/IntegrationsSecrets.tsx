import { isEnabled } from "@/config/flags";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, Database, Eye, EyeOff, GitMerge, Hash, MoreHorizontal, Plus, Wallet } from "lucide-react";
import { toast } from "@/lib/toast";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Field, Input, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/overlays";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/menus";
import { settingsService } from "@/services";
import { useProjects } from "@/features/app/queries";
import { useScans } from "@/features/launch-check/queries";
import { useRefreshBilling } from "@/features/billing/queries";
import { formatDate, timeAgo } from "@/lib/date";
import type { EnvVar, Integration } from "@/types";
import { ApiError } from "@/lib/api-client";
import { useGithubReturn } from "@/features/import/github-return";
import { ConfirmDialog, Section } from "./shared";
import { useStrings } from "@/i18n";

const icons = { github: Github, gitlab: GitMerge, slack: Hash, supabase: Database, razorpay: Wallet, stripe: CreditCard };

/** Only GitHub is real; the others stay hidden until their APIs exist. */
const shownIntegration = (i: Integration) => i.id === "github" || isEnabled("moreIntegrations");

export function IntegrationsTab({ integrations }: { integrations: Integration[] }) {
  const tr = useStrings().settingsMore.integrations;
  const refresh = useRefreshBilling();
  const [busy, setBusy] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState<Integration | null>(null);
  useGithubReturn(tr.githubReturn);
  const toggle = async (i: Integration, on: boolean) => {
    setBusy(i.id);
    try {
      await settingsService.setIntegration(i.id, on);
      refresh();
      toast.success(tr.toggled(i.name, on));
    } catch (e) {
      toast.error(tr.toggleFailed(i.name, on), { description: e instanceof ApiError ? e.message : undefined });
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {integrations.filter(shownIntegration).map((i) => {
          const Icon = icons[i.id];
          return (
            <li key={i.id} className="flex flex-col rounded-card border bg-background p-5 shadow-soft">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-input bg-muted"><Icon className="size-5" /></span>
                <div className="flex-1">
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-xs text-muted-foreground">{i.connected ? tr.connectedAs(i.account ?? "") : tr.notConnected}</p>
                </div>
                {i.connected ? <Badge tone="pass"><CheckCircle2 className="size-3" aria-hidden />{tr.connected}</Badge> : <Badge>{tr.notConnected}</Badge>}
              </div>
              <p className="mt-4 text-xs font-semibold text-muted-foreground">{tr.canDo}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{i.scopes.map((s) => <li key={s}>{s}</li>)}</ul>
              <div className="mt-auto flex items-center justify-between pt-4">
                <span className="text-xs text-muted-foreground">{i.lastUsed ? tr.lastUsed(timeAgo(i.lastUsed)) : tr.neverUsed}</span>
                {i.connected ? (
                  <Button size="sm" variant="secondary" loading={busy === i.id} onClick={() => setDisconnecting(i)}>{tr.disconnect}</Button>
                ) : (
                  <Button size="sm" loading={busy === i.id} onClick={() => toggle(i, true)}>{tr.connect}</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">{tr.mock}</p>
      <ConfirmDialog
        open={!!disconnecting}
        onOpenChange={(o) => !o && setDisconnecting(null)}
        title={tr.disconnectTitle(disconnecting?.name ?? "")}
        body={disconnecting?.id === "github" ? tr.disconnectBody.github : disconnecting?.id === "gitlab" ? tr.disconnectBody.gitlab : disconnecting?.id === "slack" ? tr.disconnectBody.slack : tr.disconnectBody.other}
        confirmLabel={tr.disconnect}
        onConfirm={() => toggle(disconnecting!, false)}
      />
    </>
  );
}

const KEY_RE = /^[A-Z][A-Z0-9_]*$/;
const mask = (v: string) => `${"•".repeat(Math.min(12, Math.max(6, v.length - 4)))}${v.slice(-4)}`;

function EnvDialog({ value, projectId, onClose, onSaved }: { value: EnvVar | "new" | null; projectId: string; onClose: () => void; onSaved: () => void }) {
  const tr = useStrings().settingsMore.secrets;
  const [key, setKey] = useState("");
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (value) (setKey(value === "new" ? "" : value.key), setVal(value === "new" ? "" : value.value));
  }, [value]);
  const keyOk = KEY_RE.test(key);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!keyOk || !val) return;
    setBusy(true);
    try {
      await settingsService.saveEnvVar({ id: value === "new" ? undefined : value?.id, projectId, key, value: val });
      onSaved();
      toast.success(tr.saved(key));
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr.failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{value === "new" ? tr.add : tr.edit(key)}</DialogTitle>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Field id="env-key" label={tr.key} hint={tr.keyHint} error={key && !keyOk ? tr.keyError : undefined}>
            <Input id="env-key" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} className="font-mono" autoComplete="off" />
          </Field>
          <Field id="env-value" label={tr.value}><Input id="env-value" type="password" value={val} onChange={(e) => setVal(e.target.value)} className="font-mono" autoComplete="off" /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>{tr.cancel}</Button>
            <Button type="submit" disabled={!keyOk || !val} loading={busy}>{tr.save}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SecretsTab({ envVars }: { envVars: EnvVar[] }) {
  const tr = useStrings().settingsMore.secrets;
  const { data: projects = [] } = useProjects();
  const { data: scans = [] } = useScans();
  const refresh = useRefreshBilling();
  const [projectId, setProjectId] = useState("p_kirana");
  const [revealed, setRevealed] = useState<string | null>(null);
  const [confirmReveal, setConfirmReveal] = useState<EnvVar | null>(null);
  const [deleting, setDeleting] = useState<EnvVar | null>(null);
  const [editing, setEditing] = useState<EnvVar | "new" | null>(null);
  const list = envVars.filter((e) => e.projectId === projectId);

  // Auto-hide a revealed value after 10 seconds.
  useEffect(() => {
    if (!revealed) return;
    const id = setTimeout(() => setRevealed(null), 10_000);
    return () => clearTimeout(id);
  }, [revealed]);

  const secretInCode = useMemo(() => scans.some((s) => s.projectId === projectId && s.status === "completed" && s.counts && s.counts.critical > 0), [scans, projectId]);

  return (
    <Section title={tr.title} description={tr.intro}>
      <p className="mb-4 flex gap-2 rounded-input border border-severity-medium/40 bg-severity-medium/10 p-3 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-severity-medium" aria-hidden /> {tr.never}</p>
      {secretInCode && (
        <p className="mb-4 rounded-input border border-severity-critical/40 bg-severity-critical/5 p-3 text-sm">
          {tr.found}
        </p>
      )}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="sm:w-64">
          <Field id="env-project" label={tr.project}>
            <Select id="env-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
          </Field>
        </div>
        <Button onClick={() => setEditing("new")}><Plus aria-hidden /> {tr.add}</Button>
      </div>
      {list.length === 0 ? (
        <p className="rounded-input border border-dashed p-6 text-center text-sm text-muted-foreground">{tr.empty}</p>
      ) : (
        <div className="relative -mx-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th scope="col" className="px-6 py-2 font-medium">{tr.cols.key}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.value}</th><th scope="col" className="hidden px-2 py-2 font-medium sm:table-cell">{tr.cols.updated}</th><th scope="col" className="px-6 py-2"><span className="sr-only">{tr.cols.actions}</span></th></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="px-6 py-3 font-mono text-xs">{e.key}</td>
                  <td className="px-2 py-3 font-mono text-xs" aria-live="polite">{revealed === e.id ? e.value : mask(e.value)}</td>
                  <td className="hidden px-2 py-3 text-muted-foreground sm:table-cell">{formatDate(e.updatedAt)}</td>
                  <td className="px-6 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="inline-flex size-8 items-center justify-center rounded-input hover:bg-muted" aria-label={tr.actionsFor(e.key)}><MoreHorizontal className="size-4" aria-hidden /></DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {revealed === e.id ? <DropdownMenuItem onSelect={() => setRevealed(null)}><EyeOff aria-hidden /> {tr.hide}</DropdownMenuItem> : <DropdownMenuItem onSelect={() => setConfirmReveal(e)}><Eye aria-hidden /> {tr.reveal}</DropdownMenuItem>}
                        <DropdownMenuItem onSelect={() => setEditing(e)}>{tr.editItem}</DropdownMenuItem>
                        <DropdownMenuItem destructive onSelect={() => setDeleting(e)}>{tr.delete}</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={!!confirmReveal} onOpenChange={(o) => !o && setConfirmReveal(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{tr.revealTitle(confirmReveal?.key ?? "")}</DialogTitle>
          <p className="mt-2 text-sm text-muted-foreground">{tr.revealBody}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmReveal(null)}>{tr.cancel}</Button>
            <Button onClick={() => (setRevealed(confirmReveal!.id), setConfirmReveal(null))}>{tr.revealFor}</Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={tr.deleteTitle(deleting?.key ?? "")}
        body={tr.deleteBody}
        confirmLabel={tr.deleteConfirm}
        onConfirm={async () => (await settingsService.deleteEnvVar(deleting!.id), refresh(), toast.success(tr.deleted(deleting!.key)))}
      />
      <EnvDialog value={editing} projectId={projectId} onClose={() => setEditing(null)} onSaved={refresh} />
    </Section>
  );
}
