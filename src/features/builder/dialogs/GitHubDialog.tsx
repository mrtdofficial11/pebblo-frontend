import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Segmented } from "@/components/ui/overlays";
import { githubService } from "@/services";
import { slugify } from "@/lib/utils";
import { timeAgo } from "@/lib/date";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

export function GitHubDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().builderData.github;
  const { project, s, update } = useBuilder();
  const [account, setAccount] = useState<string | null>(null);
  const [repos, setRepos] = useState<string[]>([]);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [name, setName] = useState("");
  const [existing, setExisting] = useState("");
  const [busy, setBusy] = useState(false);
  if (!project || !s) return null;

  const run = async (fn: () => Promise<void>, error: string) => {
    setBusy(true);
    try {
      await fn();
    } catch {
      toast.error(error);
    } finally {
      setBusy(false);
    }
  };

  const connect = () =>
    run(async () => {
      const res = await githubService.connect();
      setAccount(res.account);
      const list = await githubService.listRepos();
      setRepos(list);
      setExisting(list[0]);
      setName(slugify(project.name));
    }, tr.connectFailed);

  const link = () =>
    run(async () => {
      const repo = mode === "new" ? `${account}/${name}` : existing;
      const res = await githubService.link(repo);
      update((d) => (d.github = res));
      toast.success(tr.linked(repo));
    }, tr.linkFailed);

  const sync = () =>
    run(async () => {
      const res = await githubService.sync(s.github!.repo);
      update((d) => (d.github = { ...d.github!, ...res }));
      toast.success(tr.synced);
    }, tr.syncFailed);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="flex items-center gap-2"><Github className="size-5" /> {tr.title}</DialogTitle>
        {s.github ? (
          <div className="mt-4 space-y-4">
            <dl className="divide-y rounded-input border text-sm">
              <div className="flex justify-between gap-4 p-3"><dt className="text-muted-foreground">{tr.repository}</dt><dd className="font-mono">{s.github.repo}</dd></div>
              <div className="flex justify-between gap-4 p-3"><dt className="text-muted-foreground">{tr.status}</dt><dd>{tr.sync[s.github.sync]}</dd></div>
              <div className="flex justify-between gap-4 p-3"><dt className="text-muted-foreground">{tr.lastSync}</dt><dd>{timeAgo(s.github.lastSync)}</dd></div>
            </dl>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => (update((d) => (d.github = undefined)), toast.success(tr.disconnected))}>{tr.disconnect}</Button>
              <Button onClick={sync} loading={busy}><RefreshCw aria-hidden /> {tr.syncNow}</Button>
            </div>
          </div>
        ) : !account ? (
          <div className="mt-4 space-y-4">
            <DialogDescription>{tr.intro}</DialogDescription>
            <Button onClick={connect} loading={busy}><Github /> {tr.connect}</Button>
            <p className="text-xs text-muted-foreground">{tr.mock}</p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <DialogDescription>{tr.signedIn(account)}</DialogDescription>
            <Segmented<"new" | "existing"> label={tr.repository} value={mode} onChange={setMode} options={[{ value: "new", label: tr.createNew }, { value: "existing", label: tr.useExisting }]} />
            {mode === "new" ? (
              <Field id="gh-name" label={tr.repoName} hint={`${account}/${name || "…"}`}>
                <Input id="gh-name" value={name} onChange={(e) => setName(slugify(e.target.value))} />
              </Field>
            ) : (
              <Field id="gh-existing" label={tr.repository}>
                <Select id="gh-existing" value={existing} onChange={(e) => setExisting(e.target.value)}>
                  {repos.map((r) => <option key={r}>{r}</option>)}
                </Select>
              </Field>
            )}
            <Button onClick={link} loading={busy} disabled={mode === "new" && !name}>{tr.link}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
