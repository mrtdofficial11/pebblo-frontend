import { CornerDownRight, Play, X } from "lucide-react";
import { useBuilder } from "../store";
import { creditsLeftNow, estimateCredits, notEnoughForFollowUp } from "../credits";
import { useStrings } from "@/i18n";

/** Messages sent while the AI was working. They run in order; "Run now" stops the current reply first. */
export function FollowUpQueue() {
  const tr = useStrings().builderChat.queue;
  const { followUps, removeFollowUp, stop, send } = useBuilder();
  if (followUps.length === 0) return null;

  const runNow = async (id: string) => {
    const f = followUps.find((x) => x.id === id);
    if (!f) return;
    const [left, cost] = [await creditsLeftNow(), estimateCredits(f.text, f.mode)];
    if (left < cost) return notEnoughForFollowUp(cost, left);
    removeFollowUp(id);
    stop();
    void send(f.text, f.mode, f.currency);
  };

  return (
    <div className="mb-2 space-y-1.5" aria-label={tr.label}>
      <p className="text-xs font-medium text-muted-foreground">{tr.upNext(followUps.length)}</p>
      <ul className="space-y-1.5">
        {followUps.map((f) => (
          <li key={f.id} className="flex items-center gap-2 rounded-input border border-dashed bg-surface px-2 py-1.5 text-xs">
            <CornerDownRight className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1 truncate" title={f.text}>{f.text}</span>
            <button type="button" onClick={() => runNow(f.id)} className="inline-flex shrink-0 items-center gap-1 rounded-input px-1.5 py-0.5 font-medium text-primary hover:bg-primary/10">
              <Play className="size-3" aria-hidden /> {tr.runNow}
            </button>
            <button type="button" onClick={() => removeFollowUp(f.id)} className="flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label={tr.remove(f.text)}>
              <X className="size-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
