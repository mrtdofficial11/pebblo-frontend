import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { readForcedState, writeForcedState, type ForcedState } from "@/mocks/latency";
import { billingService } from "@/services";
import { cn } from "@/lib/utils";

const states: ForcedState[] = ["none", "loading", "empty", "error"];

/**
 * Development-only switch (bottom-left). Forces loading, empty or error states
 * from the mock services and can expire the session. Not rendered in production.
 */
export function DevSwitch() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ForcedState>(readForcedState);
  const qc = useQueryClient();
  const [lowCredits, setLowCredits] = useState(false);
  if (!import.meta.env.DEV) return null;

  const choose = (s: ForcedState) => {
    writeForcedState(s);
    setState(s);
    qc.resetQueries();
  };

  return (
    <div className="fixed bottom-20 left-3 z-[70] text-xs md:bottom-3">
      {open && (
        <div className="mb-2 w-44 rounded-card border bg-background p-2 shadow-soft" role="group" aria-label="Developer switch">
          <p className="px-2 pb-1 font-semibold">Mock state</p>
          {states.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => choose(s)}
              aria-pressed={state === s}
              className={cn("block w-full rounded-input px-2 py-1.5 text-left capitalize hover:bg-muted", state === s && "bg-primary/10 text-primary")}
            >
              {s === "none" ? "Normal" : s}
            </button>
          ))}
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("sr-session-expired"))}
            className="block w-full rounded-input px-2 py-1.5 text-left hover:bg-muted"
          >
            Expire session
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("sr-preview-error"))}
            className="block w-full rounded-input px-2 py-1.5 text-left hover:bg-muted"
          >
            Crash preview (builder)
          </button>
          <button
            type="button"
            onClick={() => {
              billingService.simulateLowCredits(!lowCredits);
              setLowCredits((v) => !v);
              qc.invalidateQueries({ queryKey: ["usage"] });
            }}
            aria-pressed={lowCredits}
            className={cn("block w-full rounded-input px-2 py-1.5 text-left hover:bg-muted", lowCredits && "bg-primary/10 text-primary")}
          >
            Low credits (85%)
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "flex size-9 items-center justify-center rounded-full border bg-background shadow-soft",
          state !== "none" && "border-severity-medium text-severity-medium",
        )}
        aria-label="Developer switch"
      >
        <FlaskConical className="size-4" aria-hidden />
      </button>
    </div>
  );
}
