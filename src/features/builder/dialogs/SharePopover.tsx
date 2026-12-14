import { useState, type FormEvent } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/primitives";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menus";
import { shareService } from "@/services";
import { cn } from "@/lib/utils";
import { useBuilder } from "../store";
import { site } from "@/config/site";
import { useStrings } from "@/i18n";

export function SharePopover() {
  const tr = useStrings().builderDialogs.share;
  const { project, s, update } = useBuilder();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [busy, setBusy] = useState(false);
  if (!project || !s) return null;
  const link = `https://preview.${site.appsDomain}/${project.id}`;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const togglePublic = async (on: boolean) => {
    update((d) => (d.share.publicLink = on));
    try {
      await shareService.setPublicLink(project.id, on);
    } catch {
      update((d) => (d.share.publicLink = !on));
      toast.error(tr.linkFailed);
    }
  };

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    if (!validEmail) return;
    setBusy(true);
    try {
      await shareService.invite(project.id, email.trim(), role);
      update((d) => d.share.invites.push({ email: email.trim(), role }));
      toast.success(tr.invited(email.trim(), tr.roles[role].toLowerCase()));
      setEmail("");
    } catch {
      toast.error(tr.inviteFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover>
      <PopoverTrigger className="flex h-9 items-center gap-1.5 rounded-input px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
        <Share2 className="size-4" aria-hidden /> <span className="hidden lg:inline">{tr.share}</span>
      </PopoverTrigger>
      <PopoverContent>
        <p className="font-semibold">{tr.title}</p>
        <label className="mt-3 flex items-center justify-between gap-3 text-sm">
          {tr.publicLink}
          <input type="checkbox" role="switch" checked={s.share.publicLink} onChange={(e) => togglePublic(e.target.checked)} className="peer sr-only" />
          <span className="relative h-5 w-9 shrink-0 rounded-pill bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring" aria-hidden>
            <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", s.share.publicLink ? "left-[18px]" : "left-0.5")} />
          </span>
        </label>
        {s.share.publicLink && (
          <div className="mt-2 flex items-center gap-1 rounded-input border bg-surface p-1 pl-2">
            <span className="flex-1 truncate font-mono text-xs">{link}</span>
            <Button size="sm" variant="ghost" className="h-7" onClick={() => navigator.clipboard?.writeText(link).then(() => toast.success(tr.linkCopied))}>
              <Copy aria-hidden />
            </Button>
          </div>
        )}
        <form onSubmit={invite} className="mt-4 space-y-2 border-t pt-4">
          <label htmlFor="share-email" className="text-sm font-medium">{tr.inviteBy}</label>
          <div className="flex gap-2">
            <Input id="share-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className="h-9" />
            <Select aria-label={tr.role} value={role} onChange={(e) => setRole(e.target.value as "viewer" | "editor")} className="h-9 w-24">
              <option value="viewer">{tr.roles.viewer}</option>
              <option value="editor">{tr.roles.editor}</option>
            </Select>
          </div>
          <Button size="sm" type="submit" disabled={!validEmail} loading={busy} className="w-full">{tr.send}</Button>
        </form>
        {s.share.invites.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {s.share.invites.map((i) => (
              <li key={i.email} className="flex justify-between"><span>{i.email}</span><span>{tr.pending(tr.roles[i.role])}</span></li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
