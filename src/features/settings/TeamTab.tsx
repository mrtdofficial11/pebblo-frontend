import { useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { Mail, RotateCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Field, Input, Select } from "@/components/ui/primitives";
import { planLimits, settingsService } from "@/services";
import { useSubscription, useRefreshBilling } from "@/features/billing/queries";
import { timeAgo } from "@/lib/date";
import type { Role, TeamMember } from "@/types";
import { ConfirmDialog, Section } from "./shared";
import { useStrings } from "@/i18n";

const roleIds: Role[] = ["owner", "admin", "editor", "viewer"];

export function TeamTab({ workspaceName, members }: { workspaceName: string; members: TeamMember[] }) {
  const tr = useStrings().settingsTeam.team;
  const roles = roleIds.map((id) => ({ id, label: tr.roles[id] }));
  const refresh = useRefreshBilling();
  const { data: sub } = useSubscription();
  const [name, setName] = useState(workspaceName);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const seats = sub ? planLimits[sub.plan].seats : 1;
  const active = members.filter((m) => m.status === "active");
  const pending = members.filter((m) => m.status === "invited");
  const full = members.length >= seats;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const run = async (fn: () => Promise<unknown>, message: string) => {
    try {
      await fn();
      refresh();
      toast.success(message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr.failed);
    }
  };

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk || full) return;
    setBusy(true);
    await run(() => settingsService.invite(email.trim(), role), tr.inviteSent(email.trim()));
    setEmail("");
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <Section title={tr.workspace}>
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => (e.preventDefault(), name.trim().length > 1 && run(() => settingsService.saveWorkspaceName(name.trim()), tr.renamed))}>
          <div className="flex-1"><Field id="ws-name" label={tr.workspaceName}><Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} /></Field></div>
          <Button type="submit" variant="secondary" disabled={name.trim() === workspaceName || name.trim().length < 2}>{tr.save}</Button>
        </form>
      </Section>

      <Section title={tr.members} description={tr.seats(members.length, seats, full)}>
        <div className="relative -mx-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th scope="col" className="px-6 py-2 font-medium">{tr.cols.member}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.role}</th><th scope="col" className="px-2 py-2 font-medium">{tr.cols.status}</th><th scope="col" className="px-6 py-2"><span className="sr-only">{tr.cols.actions}</span></th></tr>
            </thead>
            <tbody>
              {active.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary" aria-hidden>{m.name.charAt(0).toUpperCase()}</span>
                      <span><span className="block font-medium">{m.name}</span><span className="text-xs text-muted-foreground">{m.email}</span></span>
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    {m.role === "owner" ? tr.roles.owner : (
                      <Select aria-label={tr.roleFor(m.name)} value={m.role} className="h-9 w-32" onChange={(e) => run(() => settingsService.changeRole(m.id, e.target.value as Role), tr.roleUpdated)}>
                        {roles.filter((r) => r.id !== "owner").map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                      </Select>
                    )}
                  </td>
                  <td className="px-2 py-3"><Badge tone="pass">{tr.active}</Badge></td>
                  <td className="px-6 py-3 text-right">
                    {m.role !== "owner" && <Button size="sm" variant="ghost" onClick={() => setRemoving(m)} aria-label={tr.remove(m.name)}><Trash2 aria-hidden /></Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pending.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold">{tr.pending}</h3>
            <ul className="mt-2 divide-y rounded-input border">
              {pending.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-2 p-3 text-sm">
                  <Mail className="size-4 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{m.email} · {roles.find((r) => r.id === m.role)?.label} · {tr.sent(m.invitedAt ? timeAgo(m.invitedAt) : "")}</span>
                  <Button size="sm" variant="ghost" onClick={() => run(() => settingsService.resendInvite(m.id), tr.resent)}><RotateCw aria-hidden /> {tr.resend}</Button>
                  <Button size="sm" variant="ghost" onClick={() => run(() => settingsService.removeMember(m.id), tr.revoked)}>{tr.revoke}</Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={invite} className="mt-6 grid gap-3 sm:grid-cols-[1fr_150px_auto] sm:items-end">
          <Field id="invite-email" label={tr.inviteBy}><Input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com" disabled={full} /></Field>
          <Field id="invite-role" label={tr.role}>
            <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={full}>
              {roles.filter((r) => r.id !== "owner").map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </Select>
          </Field>
          <Button type="submit" disabled={!emailOk || full} loading={busy}>{tr.sendInvite}</Button>
        </form>
      </Section>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={tr.removeTitle(removing?.name ?? "")}
        body={tr.removeBody}
        confirmLabel={tr.removeConfirm}
        onConfirm={() => run(() => settingsService.removeMember(removing!.id), tr.removed(removing!.name))}
      />
    </div>
  );
}
