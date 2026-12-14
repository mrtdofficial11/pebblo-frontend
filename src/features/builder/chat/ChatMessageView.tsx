import { useState } from "react";
import { CheckCircle2, ChevronDown, Copy, FileCode2, Hammer, Loader2, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

function Steps({ steps, streaming }: { steps: NonNullable<ChatMessage["steps"]>; streaming: boolean }) {
  const tr = useStrings().builderChat.message;
  const [open, setOpen] = useState(true);
  if (!steps.length && !streaming) return null;
  return (
    <div className="mt-3 rounded-input border bg-background">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold">
        {tr.whatIDid}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul className="space-y-1.5 border-t px-3 py-2 text-xs">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-2 animate-in fade-in-0">
              <CheckCircle2 className="size-3.5 text-severity-pass" aria-hidden /> {s.label}
              <span className="sr-only">{tr.done}</span>
            </li>
          ))}
          {streaming && (
            <li className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden /> {tr.working}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export function ChatMessageView({
  message,
  isLast,
  lastUserText,
  onRegenerate,
  onBuildPlan,
  onSuggestion,
}: {
  message: ChatMessage;
  isLast: boolean;
  lastUserText?: string;
  onRegenerate: () => void;
  onBuildPlan: () => void;
  onSuggestion: (text: string) => void;
}) {
  const tr = useStrings().builderChat.message;
  const streamingId = useBuilder((s) => s.streamingId);
  const openFile = useBuilder((s) => s.openFile);
  const update = useBuilder((s) => s.update);
  const streaming = streamingId === message.id;

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-card rounded-br-[4px] bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          {message.mode === "plan" && <span className="mb-1 block text-[11px] font-semibold uppercase opacity-80">{tr.plan}</span>}
          {message.image && <img src={message.image} alt={tr.screenshot} className="mb-2 max-h-48 w-full rounded-input bg-white object-contain" />}
          {message.text}
        </div>
      </div>
    );
  }

  const feedback = (value: "up" | "down") =>
    update((d) => {
      const m = d.messages.find((x) => x.id === message.id);
      if (m) m.feedback = m.feedback === value ? undefined : value;
    });

  const actionBtn = "flex size-8 items-center justify-center rounded-input text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <div className="max-w-full">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span className="bg-brand-gradient size-5 rounded-full" aria-hidden /> {tr.ai}
        {message.creditsUsed !== undefined && (
          <span className="font-normal">
            {tr.credits(message.creditsUsed)}
          </span>
        )}
      </div>
      <div className="whitespace-pre-wrap text-sm leading-relaxed">
        {message.text || (streaming && <span className="text-muted-foreground">{tr.thinking}</span>)}
        {streaming && message.text && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-foreground/70 align-middle" aria-hidden />}
      </div>
      <Steps steps={message.steps ?? []} streaming={streaming} />
      {!!message.files?.length && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {message.files.map((f) => (
            <button key={f} type="button" onClick={() => openFile(f)} className="inline-flex items-center gap-1 rounded-pill border bg-background px-2 py-1 font-mono text-[11px] hover:border-primary/60 hover:text-primary">
              <FileCode2 className="size-3" aria-hidden /> {f.split("/").pop()}
            </button>
          ))}
        </div>
      )}
      {!streaming && message.text && (
        <>
          {message.mode === "plan" && isLast && (
            <Button size="sm" className="mt-3" onClick={onBuildPlan} disabled={!lastUserText}>
              <Hammer aria-hidden /> {tr.buildPlan}
            </Button>
          )}
          <div className="mt-2 flex items-center gap-0.5">
            <button
              type="button"
              className={actionBtn}
              aria-label={tr.copy}
              onClick={() => navigator.clipboard?.writeText(message.text).then(() => toast.success(tr.copied))}
            >
              <Copy className="size-3.5" aria-hidden />
            </button>
            <button type="button" className={cn(actionBtn, message.feedback === "up" && "text-primary")} aria-label={tr.good} aria-pressed={message.feedback === "up"} onClick={() => feedback("up")}>
              <ThumbsUp className="size-3.5" aria-hidden />
            </button>
            <button type="button" className={cn(actionBtn, message.feedback === "down" && "text-severity-critical")} aria-label={tr.bad} aria-pressed={message.feedback === "down"} onClick={() => feedback("down")}>
              <ThumbsDown className="size-3.5" aria-hidden />
            </button>
            {isLast && lastUserText && (
              <button type="button" className={cn(actionBtn, "w-auto gap-1 px-2 text-xs")} onClick={onRegenerate}>
                <RotateCcw className="size-3.5" aria-hidden /> {tr.regenerate}
              </button>
            )}
          </div>
          {isLast && !!message.suggestions?.length && (
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label={tr.suggestions}>
              {message.suggestions
                .filter((s) => s !== "Build this plan")
                .map((s) => (
                  <button key={s} type="button" onClick={() => onSuggestion(s)} className="rounded-pill border bg-background px-3 py-1 text-xs hover:border-primary/60 hover:text-primary">
                    {s}
                  </button>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
