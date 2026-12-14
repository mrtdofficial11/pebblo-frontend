import { useState, type FormEvent } from "react";
import { Bot, Code2, FileArchive, GitMerge, Globe, Heart, Layers, Sparkles, Terminal, Zap, type LucideIcon } from "lucide-react";
import { toast } from "@/lib/toast";
import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge, Input } from "@/components/ui/primitives";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menus";
import { importService } from "@/services";
import { isEnabled } from "@/config/flags";
import { cn } from "@/lib/utils";
import type { ImportSource } from "@/types";
import { useStrings } from "@/i18n";

/** Names and descriptions come from the strings (importer.sources.items). */
export const sources: { id: ImportSource; icon: LucideIcon | typeof Github; soon?: boolean }[] = [
  { id: "github", icon: Github },
  { id: "gitlab", icon: GitMerge },
  { id: "zip", icon: FileArchive },
  { id: "lovable", icon: Heart },
  { id: "bolt", icon: Zap },
  { id: "replit", icon: Terminal },
  { id: "v0", icon: Sparkles },
  { id: "cursor", icon: Code2 },
  { id: "emergent", icon: Bot, soon: !isEnabled("emergentImport") },
  { id: "base44", icon: Layers, soon: true },
];

function WaitlistPopover({ name, children }: { name: string; children: React.ReactNode }) {
  const tr = useStrings().importer.sources;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    await importService.joinWaitlist(name, email.trim());
    setBusy(false);
    setEmail("");
    toast.success(tr.waitlisted(name));
  };
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start">
        <p className="text-sm">{tr.waitlistBody}</p>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <label htmlFor={`wl-${name}`} className="sr-only">{tr.email}</label>
          <Input id={`wl-${name}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-9" />
          <Button size="sm" type="submit" disabled={!valid} loading={busy}>{tr.join}</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function SourceStep({ value, onPick }: { value?: ImportSource; onPick: (s: ImportSource) => void }) {
  const tr = useStrings().importer.sources;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={tr.label}>
      {sources.map(({ id, icon: Icon, soon }) => {
        const { name, desc } = tr.items[id];
        const card = (
          <button
            type="button"
            role="radio"
            aria-checked={value === id}
            aria-disabled={soon || undefined}
            onClick={() => !soon && onPick(id)}
            className={cn(
              "flex h-full w-full items-start gap-3 rounded-card border bg-background p-4 text-left transition-colors",
              soon ? "opacity-70" : "hover:border-primary/60",
              value === id && "border-primary ring-1 ring-primary",
            )}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-input bg-primary/10 text-primary">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 font-semibold">
                {name} {soon && <Badge>{tr.comingSoon}</Badge>}
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{desc}</span>
            </span>
          </button>
        );
        return <li key={id}>{soon ? <WaitlistPopover name={name}>{card}</WaitlistPopover> : card}</li>;
      })}
      <li className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">
        <Globe className="size-3.5" aria-hidden /> {tr.readOnly}
      </li>
    </ul>
  );
}
