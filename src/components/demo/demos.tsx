import { useEffect, useState } from "react";
import { CheckCircle2, GitBranch, Loader2, Sparkles } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";
import { ScoreRing } from "@/components/marketing/ScoreRing";
import { SeverityPill } from "@/components/marketing/SeverityPill";
import { sampleFindings } from "@/content/checks";
import { cn } from "@/lib/utils";
import { site } from "@/config/site";

/** Advances a step counter on an interval while `running`; resets when `cycle` changes. */
function useSteps(total: number, ms: number, running: boolean, cycle: number) {
  const [step, setStep] = useState(0);
  const reducedMotion = usePreferences((s) => s.reducedMotion);
  const reduced = reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => setStep(0), [cycle]);
  useEffect(() => {
    if (!running || reduced || step >= total) return;
    const id = setTimeout(() => setStep((s) => s + 1), ms);
    return () => clearTimeout(id);
  }, [running, reduced, step, total, ms]);
  return reduced ? total : step;
}

const PROMPT = "A booking app for my salon with UPI payments";

export function BuildDemo({ running, cycle }: { running: boolean; cycle: number }) {
  const [service, setService] = useState(0);
  const [time, setTime] = useState("11:30");
  const [confirmed, setConfirmed] = useState(false);
  const phase = useSteps(2, 1100, running, cycle);
  const services = ["Haircut · ₹400", "Facial · ₹900", "Manicure · ₹500"];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-xl border bg-primary/[0.035] p-3 text-sm">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Sparkles className="size-4" aria-hidden /></span>
        <span className="text-[13px] leading-relaxed">{PROMPT}</span>
      </div>
      <div className="overflow-hidden rounded-xl border">
        <div className="flex items-center gap-1.5 border-b bg-surface px-3 py-2.5">
          <span className="size-2 rounded-full bg-border" aria-hidden /><span className="size-2 rounded-full bg-border" aria-hidden /><span className="size-2 rounded-full bg-border" aria-hidden />
          <span className="ml-2 truncate text-[11px] text-muted-foreground">glow-salon.{site.appsDomain}</span>
          <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-primary">Preview</span>
        </div>
        <div className="salon-preview p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-[#dce2d8] pb-3">
            <span className="font-serif text-lg font-semibold tracking-tight">glow<span className="ml-1 font-sans text-[9px] font-medium uppercase tracking-[0.2em]">studio</span></span>
            <span className="text-[10px] uppercase tracking-wider">A little time for you</span>
          </div>
          <div className="my-4 grid grid-cols-[1fr_90px] items-center gap-3">
            <div><p className="font-serif text-[28px] leading-[1.1] tracking-tight">Good hair.<br />Great energy.</p><p className="mt-2 text-xs text-[#5b6b60]">Your next feel-good moment starts here.</p></div>
            <div className="salon-art h-24 rounded-t-full rounded-b-xl" aria-hidden><span className="absolute bottom-3 left-0 right-0 z-10 text-center font-serif text-3xl italic text-[#426b53]">g.</span></div>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-label="Demo salon service">
            {services.map((label, i) => <button type="button" key={label} aria-pressed={service === i} onClick={() => { setService(i); setConfirmed(false); }} className="salon-service rounded-lg px-1 py-2 text-[10px] font-medium sm:text-[11px]">{label}</button>)}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" aria-label="Demo appointment time">{["10:00", "11:30", "14:00"].map((slot) => <button type="button" key={slot} aria-pressed={time === slot} onClick={() => { setTime(slot); setConfirmed(false); }} className="salon-time rounded-md px-2 py-1.5 text-[10px]">{slot}</button>)}</div>
            <button type="button" onClick={() => setConfirmed(true)} className="shrink-0 rounded-lg bg-[#315541] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#23432f]">Try booking</button>
          </div>
          {confirmed && <p role="status" className="mt-3 text-xs">Demo booking selected: {services[service].split(" · ")[0]} at {time}. No payment taken.</p>}
        </div>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-3.5 text-accent" aria-hidden />{phase < 2 ? "Turning a simple idea into a working app" : "Your idea, brought to life. Try the preview above."}</p>
    </div>
  );
}

const IMPORT_STEPS = ["Reading code", "Finding framework", "Mapping database"];

export function ImportDemo({ running, cycle }: { running: boolean; cycle: number }) {
  const step = useSteps(IMPORT_STEPS.length, 1200, running, cycle);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-input border bg-background p-3 font-mono text-sm">
        <GitBranch className="size-4 text-primary" aria-hidden />
        github.com/yourname/my-app
      </div>
      <ul className="space-y-2">
        {IMPORT_STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={label} className="flex items-center gap-3 rounded-input border bg-background p-3 text-sm">
              {done ? (
                <CheckCircle2 className="size-4 text-severity-pass" aria-hidden />
              ) : active ? (
                <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
              ) : (
                <span className="size-4 rounded-full border" aria-hidden />
              )}
              <span className={cn(!done && !active && "text-muted-foreground")}>{label}</span>
              {done && <span className="sr-only">done</span>}
            </li>
          );
        })}
      </ul>
      {step >= IMPORT_STEPS.length && (
        <p className="animate-in fade-in-0 rounded-input bg-muted p-3 text-sm">
          Found: React + Vite, Supabase client, Razorpay SDK. Ready for a Launch Check.
        </p>
      )}
    </div>
  );
}

export function CheckDemo({ running, cycle }: { running: boolean; cycle: number }) {
  const shown = useSteps(3, 900, running, cycle);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <ScoreRing key={cycle} score={72} animate size={128} />
      <ul className="w-full flex-1 space-y-2">
        {sampleFindings.slice(0, 3).map((f, i) => (
          <li
            key={f.id}
            className={cn(
              "rounded-input border bg-background p-3 transition-all duration-200",
              i < shown ? "opacity-100" : "translate-y-1 opacity-0",
            )}
          >
            <SeverityPill severity={f.severity} />
            <p className="mt-1 text-sm font-medium">{f.title}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
