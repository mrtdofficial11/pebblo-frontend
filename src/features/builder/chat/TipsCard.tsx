import { MessageSquareText, MousePointerClick, Rocket, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { TIPS_KEY, useBuilder } from "../store";
import { useStrings } from "@/i18n";

const tipIcons = [MessageSquareText, MousePointerClick, ScrollText, Rocket];
/** Index of the tip whose title opens Project instructions. */
const ACTION_TIP = 2;

/** First-time tips pinned above the chat. "Got it" hides them for good; reopen from the lightbulb in the top bar. */
export function TipsCard() {
  const tr = useStrings().builderChat.tips;
  const { tipsOpen, set } = useBuilder();
  if (!tipsOpen) return null;
  const done = () => {
    storage.set(TIPS_KEY, true);
    set({ tipsOpen: false });
  };
  return (
    <section aria-label={tr.label} className="rounded-card border border-primary/30 bg-primary/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{tr.title}</p>
        <Button size="sm" className="h-8" onClick={done}>
          {tr.gotIt}
        </Button>
      </div>
      <ol className="mt-2 grid gap-2 sm:grid-cols-2">
        {tr.items.map(({ title, body }, i) => {
          const Icon = tipIcons[i];
          const action = i === ACTION_TIP;
          return (
          <li key={title} className="flex gap-2">
            <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span className="text-xs leading-snug">
              {action ? (
                <button type="button" onClick={() => set({ instructionsOpen: true })} className="block font-medium text-primary hover:underline">
                  {title}
                </button>
              ) : (
                <span className="block font-medium">{title}</span>
              )}
              <span className="text-muted-foreground">{body}</span>
            </span>
          </li>
          );
        })}
      </ol>
    </section>
  );
}
