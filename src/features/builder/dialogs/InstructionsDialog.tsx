import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { useBuilder } from "../store";
import { useStrings } from "@/i18n";

const MAX = 1000;

/**
 * Project instructions: a short note the AI follows on every message,
 * so people do not have to repeat themselves.
 */
export function InstructionsDialog() {
  const tr = useStrings().builderDialogs.instructions;
  const { instructionsOpen, set, s, update } = useBuilder();
  const [text, setText] = useState("");

  useEffect(() => {
    if (instructionsOpen) setText(s?.instructions ?? "");
  }, [instructionsOpen, s?.instructions]);

  const close = () => set({ instructionsOpen: false });
  const save = () => {
    const value = text.trim();
    update((d) => (d.instructions = value || undefined));
    toast.success(value ? tr.saved : tr.removed);
    close();
  };

  return (
    <Dialog open={instructionsOpen} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{tr.title}</DialogTitle>
        <DialogDescription className="mt-1">{tr.intro}</DialogDescription>
        <label htmlFor="project-instructions" className="sr-only">
          {tr.title}
        </label>
        <Textarea
          id="project-instructions"
          className="mt-4"
          rows={6}
          maxLength={MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tr.placeholder}
          autoFocus
        />
        <p className="mt-1 text-right text-xs text-muted-foreground" aria-live="polite">
          {text.length} / {MAX}
        </p>
        <p className="mt-2 text-xs font-semibold text-muted-foreground">{tr.examplesLabel}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tr.examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setText((t) => (t.trim() ? `${t.trim()}\n${ex}` : ex).slice(0, MAX))}
              className="rounded-pill border px-2.5 py-1 text-xs hover:border-primary/60 hover:text-primary"
            >
              {ex}
            </button>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>
            {tr.cancel}
          </Button>
          <Button onClick={save}>{tr.save}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
