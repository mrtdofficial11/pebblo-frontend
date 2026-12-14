import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Coins, Paperclip, ScrollText, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Segmented } from "@/components/ui/overlays";
import { usePreferences } from "@/hooks/use-preferences";
import { cn } from "@/lib/utils";
import { useBuilder } from "../store";
import { useQuery } from "@tanstack/react-query";
import { useCreditLimit } from "@/features/app/queries";
import { FollowUpQueue } from "./FollowUpQueue";
import { estimateCredits } from "../credits";
import { billingService } from "@/services";
import { useStrings } from "@/i18n";

const LOW = 20;


export function Composer() {
  const tr = useStrings().builderChat.composer;
  const { send, stop, followUp, streamingId, composerSeed, s, set } = useBuilder();
  const currency = usePreferences((p) => p.currency);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"plan" | "build">("build");
  const [files, setFiles] = useState<File[]>([]);
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { left, by: limitedBy } = useCreditLimit();
  const controls = useQuery({
    queryKey: ["spend-controls"],
    queryFn: billingService.getSpendControls,
  }).data;
  // Check-in before a big request; "skip" lasts until the page is closed.
  const [checkIn, setCheckIn] = useState(false);
  const [skipCheckIn, setSkipCheckIn] = useState(false);
  // Until usage loads, do not show the out-of-credits card.
  const credits = left ?? Infinity;
  const cost = estimateCredits(text, mode);
  const streaming = !!streamingId;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  // Text queued from elsewhere: Fix with AI, suggestions. Each seed is handled once.
  const handled = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!composerSeed || handled.current === composerSeed.nonce) return;
    handled.current = composerSeed.nonce;
    if (composerSeed.send) {
      void send(composerSeed.text, "build", currency);
    } else {
      setText(composerSeed.text);
      ref.current?.focus();
    }
  }, [composerSeed, send, currency]);

  const submit = (confirmed = false) => {
    if (!text.trim() || credits < cost) return;
    const from = controls?.confirmFrom ?? null;
    if (!confirmed && !skipCheckIn && from !== null && cost >= from) {
      setCheckIn(true);
      return;
    }
    setCheckIn(false);
    // While the AI works, the message is noted on the current reply and runs next.
    if (streaming) followUp(text.trim(), mode, currency);
    else void send(text.trim(), mode, currency);
    setText("");
    setFiles([]);
  };

  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    setFiles((f) => [...f, ...Array.from(e.target.files ?? [])].slice(0, 5));
    e.target.value = "";
  };

  if (credits <= 0) {
    return (
      <div className="m-3 rounded-card border border-severity-critical/40 bg-severity-critical/5 p-4" role="alert">
        {limitedBy === "cap" ? (
          <>
            <p className="font-semibold">{tr.capTitle}</p>
            <p className="mt-1 text-sm text-muted-foreground">{tr.capBody}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" asChild>
                <Link to="/app/billing#spending">{tr.changeCap}</Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="font-semibold">{tr.outTitle}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {tr.outBody}
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" asChild>
                <Link to="/app/billing">{tr.upgrade}</Link>
              </Button>
              <Button size="sm" variant="secondary" asChild>
                <Link to="/app/billing">{tr.buy}</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="border-t bg-background p-3">
      <FollowUpQueue />
      {s?.instructions && (
        <button
          type="button"
          onClick={() => set({ instructionsOpen: true })}
          className="mb-2 flex w-full items-center gap-1.5 truncate rounded-input bg-primary/5 px-2 py-1 text-left text-xs text-muted-foreground hover:text-foreground"
          title={s.instructions}
        >
          <ScrollText className="size-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate">
            <span className="font-medium text-foreground">{tr.instructionsOn}</span> {s.instructions.split(/\r?\n/)[0]}
          </span>
        </button>
      )}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <Segmented<"plan" | "build">
          label={tr.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "plan", label: tr.plan },
            { value: "build", label: tr.build },
          ]}
        />
        <span
          className={cn(
            "inline-flex items-center gap-1 whitespace-nowrap rounded-pill px-2.5 py-1 text-xs font-medium",
            credits < LOW ? "bg-severity-medium/15 text-severity-medium" : "bg-muted text-muted-foreground",
          )}
          aria-live="polite"
        >
          <Coins className="size-3.5" aria-hidden />
          {tr.about(cost)}
          {left !== undefined && tr.left(left)}
          {left !== undefined && (limitedBy === "cap" || left < LOW) && (
            <span className="sr-only">{limitedBy === "cap" ? tr.underCap : ""}{left < LOW ? tr.runningLow : ""}</span>
          )}
        </span>
      </div>
      <div className="rounded-card border bg-background focus-within:ring-2 focus-within:ring-ring">
        <label htmlFor="composer" className="sr-only">
          {tr.label}
        </label>
        <textarea
          id="composer"
          ref={ref}
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={
            streaming
              ? tr.phFollowUp
              : mode === "plan"
                ? tr.phPlan
                : tr.phBuild
          }
          className="block w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
        />
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 px-3 pt-2" aria-label={tr.attachments}>
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-1 rounded-pill border bg-surface py-0.5 pl-2.5 pr-1 text-xs">
                <span className="max-w-32 truncate">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((all) => all.filter((_, n) => n !== i))}
                  className="flex size-5 items-center justify-center rounded-full hover:bg-muted"
                  aria-label={tr.remove(f.name)}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between p-2">
          <input ref={fileRef} type="file" accept="image/*,.pdf,.txt" multiple hidden onChange={onFiles} />
          <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()} aria-label={tr.attach}>
            <Paperclip aria-hidden />
          </Button>
          <span className="hidden text-[11px] text-muted-foreground sm:inline">{tr.keys}</span>
          <div className="flex items-center gap-1.5">
            {streaming && (
              <Button type="button" size="icon" variant="secondary" onClick={stop} aria-label={tr.stop}>
                <Square className="!size-3.5 fill-current" aria-hidden />
              </Button>
            )}
            {(!streaming || text.trim()) && (
              <Button
                type="button"
                size="icon"
                onClick={() => submit()}
                disabled={!text.trim() || credits < cost}
                aria-label={streaming ? tr.sendFollowUp : tr.send}
                title={streaming ? tr.followUpTitle : undefined}
              >
                <ArrowUp aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </div>
      {text.trim() && left !== undefined && credits > 0 && credits < cost && (
        <p className="mt-2 text-xs text-severity-medium" role="status">
          {tr.needs(cost, credits, limitedBy === "cap")}
          {mode === "build" ? (cost > 2 && credits >= 2 ? tr.shorten : tr.switchPlan) : ""}
          <Link to={limitedBy === "cap" ? "/app/billing#spending" : "/app/billing"} className="font-medium underline">
            {limitedBy === "cap" ? tr.raiseCap : tr.addCredits}
          </Link>
          .
        </p>
      )}
      <Dialog open={checkIn} onOpenChange={setCheckIn}>
        <DialogContent>
          <DialogTitle>{tr.checkTitle(cost)}</DialogTitle>
          <DialogDescription className="mt-2">
            {tr.checkBody(left !== undefined ? String(left) : tr.some, limitedBy === "cap")}
          </DialogDescription>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={skipCheckIn} onChange={(e) => setSkipCheckIn(e.target.checked)} className="size-4 accent-primary" />
            {tr.skip}
          </label>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" asChild>
              <Link to="/app/billing#spending">{tr.changeSetting}</Link>
            </Button>
            <Button variant="secondary" onClick={() => setCheckIn(false)}>
              {tr.edit}
            </Button>
            <Button onClick={() => submit(true)}>{tr.continue(cost)}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
