import { Link } from "react-router-dom";
import type { ChatMessage } from "@/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/hooks/use-preferences";
import { useBuilder } from "../store";
import { useCreditsLeft } from "@/features/app/queries";
import { ChatMessageView } from "./ChatMessageView";
import { Composer } from "./Composer";
import { TipsCard } from "./TipsCard";
import { useStrings } from "@/i18n";

function ErrorFixCard() {
  const tr = useStrings().builderChat.panel;
  const { previewStatus, previewError, ask, streamingId } = useBuilder();
  const left = useCreditsLeft();
  if (previewStatus !== "error" || !previewError || streamingId) return null;
  return (
    <div className="mx-3 mb-3 rounded-card border border-severity-critical/40 bg-severity-critical/5 p-3" role="alert">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="size-4 text-severity-critical" aria-hidden /> {tr.previewError}
      </p>
      <p className="mt-1 break-words font-mono text-xs text-muted-foreground">{previewError}</p>
      <Button size="sm" className="mt-2" disabled={left !== undefined && left < 1} onClick={() => ask(tr.fixPrompt(previewError), true)}>
        {tr.fixIt}
      </Button>
    </div>
  );
}

/** Stable empty list: a new [] on every render would make the store selector loop forever. */
const NO_MESSAGES: ChatMessage[] = [];

export function ChatPanel() {
  const tr = useStrings().builderChat.panel;
  const messages = useBuilder((s) => s.s?.messages ?? NO_MESSAGES);
  const streamingId = useBuilder((s) => s.streamingId);
  const send = useBuilder((s) => s.send);
  const ask = useBuilder((s) => s.ask);
  const currency = usePreferences((p) => p.currency);
  const listRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  /** Stay pinned to the newest message until the user scrolls up. */
  const stick = useRef(true);
  const [atBottom, setAtBottom] = useState(true);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    stick.current = true;
    setAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Keep pinned while content grows (streamed text, steps, chips, suggestions).
  useEffect(() => {
    const el = listRef.current;
    const content = contentRef.current;
    if (!el || !content) return;
    const ro = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(content);
    el.scrollTop = el.scrollHeight;
    return () => ro.disconnect();
  }, []);

  // Sending a message always jumps to the newest reply.
  const count = messages.length;
  useEffect(() => {
    if (count) scrollToBottom(false);
  }, [count, scrollToBottom]);

  // Unpin only when the user scrolls up; content growing below must not unpin.
  const lastTop = useRef(0);
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (nearBottom) stick.current = true;
    else if (el.scrollTop < lastTop.current - 2) stick.current = false;
    lastTop.current = el.scrollTop;
    setAtBottom(stick.current || nearBottom);
  };

  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  return (
    <section aria-label={tr.label} className="flex h-full min-h-0 flex-col bg-surface">
      <div className="max-h-[55%] shrink-0 overflow-y-auto px-4 pt-4 empty:hidden">
        <TipsCard />
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={listRef} onScroll={onScroll} className="relative h-full overflow-y-auto" role="log" aria-live="polite" aria-busy={!!streamingId}>
          <div ref={contentRef} className="space-y-6 p-4">
          {messages.map((m, i) => (
            <ChatMessageView
              key={m.id}
              message={m}
              isLast={i === messages.length - 1}
              lastUserText={lastUser?.text}
              onRegenerate={() => lastUser && send(lastUser.text, lastUser.mode, currency)}
              onBuildPlan={() => lastUser && send(lastUser.text, "build", currency)}
              onSuggestion={(t) => ask(t)}
            />
          ))}
          </div>
        </div>
        {!atBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom()}
            className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-pill border bg-background px-3 py-1.5 text-xs font-medium shadow-soft"
          >
            <ArrowDown className="size-3.5" aria-hidden /> {tr.jump}
          </button>
        )}
      </div>
      <ErrorFixCard />
      <Composer />
      <Link to="/app/help" className="flex items-center justify-center gap-1.5 border-t bg-background py-2 text-xs text-muted-foreground hover:text-foreground">
        <LifeBuoy className="size-3.5" aria-hidden /> {tr.stuck} <span className="font-medium text-primary">{tr.help}</span>
      </Link>
    </section>
  );
}
