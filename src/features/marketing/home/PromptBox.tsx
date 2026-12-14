import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Hammer, Wrench } from "lucide-react";
import { appUrl, cn } from "@/lib/utils";
import { savePendingStart, type PendingStart } from "@/lib/pending-start";
import { trackEvent } from "@/lib/analytics";
import { normalizeSiteUrl } from "@/services/quick-check.service";

const buildIdeas = [
  "A booking app for my salon with UPI payments",
  "An online shop for handmade candles",
  "A menu and WhatsApp ordering page for my café",
  "A dashboard for my team's weekly tasks",
];

export const ideaChips: { label: string; kind: PendingStart["kind"]; text: string }[] = [
  { label: "Salon booking", kind: "build", text: "A booking app for my salon with UPI payments" },
  { label: "Online shop", kind: "build", text: "An online shop with a cart and UPI checkout" },
  { label: "Café menu", kind: "build", text: "A café menu with WhatsApp ordering" },
  { label: "Fix my Lovable app", kind: "fix", text: "" },
];

const REPO_RE = /^(https?:\/\/)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i;

/** Signed-in visitors go straight to the app screen; others sign up first. */
function startPath(kind: PendingStart["kind"]) {
  const signedIn = (() => {
    try {
      return localStorage.getItem("sr-session") === "1";
    } catch {
      return false;
    }
  })();
  if (!signedIn) return appUrl("/signup");
  return appUrl(kind === "build" ? "/new" : "/import");
}

/**
 * The landing page's main action: describe an app to build, or paste a repo to fix.
 * What the visitor types carries into the app after sign-up.
 */
export function PromptBox({ source, className }: { source: string; className?: string }) {
  const [kind, setKind] = useState<PendingStart["kind"]>("build");
  const [text, setText] = useState("");
  const [idea, setIdea] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Rotate the placeholder idea while the box is empty.
  useEffect(() => {
    if (text || kind !== "build") return;
    const id = setInterval(() => setIdea((i) => (i + 1) % buildIdeas.length), 3200);
    return () => clearInterval(id);
  }, [text, kind]);

  const repoInvalid = kind === "fix" && text.trim().length > 0 && !REPO_RE.test(text.trim());
  const liveSite = repoInvalid && normalizeSiteUrl(text) !== null;
  const ready = kind === "build" ? text.trim().length > 0 : REPO_RE.test(text.trim());

  const go = (k: PendingStart["kind"], value: string) => {
    savePendingStart({ kind: k, text: value.trim() });
    trackEvent("cta_click", { cta: k === "build" ? "hero_prompt_build" : "hero_prompt_fix", source });
    window.location.assign(startPath(k));
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (ready) go(kind, text);
  };

  return (
    <div className={cn("w-full", className)}>
      <form onSubmit={submit} className="prompt-box rounded-[22px] border bg-background p-2.5 text-left">
        <div role="tablist" aria-label="What do you want to do?" className="flex gap-1 p-1">
          {(
            [
              { id: "build", label: "Build an app", icon: Hammer },
              { id: "fix", label: "Fix my app", icon: Wrench },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={kind === id}
              onClick={() => {
                setKind(id);
                setText("");
                requestAnimationFrame(() => ref.current?.focus());
              }}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-pill px-3 text-xs font-semibold transition-colors",
                kind === id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden /> {label}
            </button>
          ))}
        </div>
        <label htmlFor={`prompt-${source}`} className="sr-only">
          {kind === "build" ? "Describe the app you want to build" : "Your app's GitHub link"}
        </label>
        <textarea
          id={`prompt-${source}`}
          ref={ref}
          rows={kind === "build" ? 3 : 1}
          value={text}
          onChange={(e) => setText(kind === "fix" ? e.target.value.replace(/\s/g, "") : e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          aria-invalid={repoInvalid}
          placeholder={kind === "build" ? `Describe your app… for example, “${buildIdeas[idea]}”` : "Paste your GitHub link, like github.com/you/my-app"}
          className="block w-full resize-none bg-transparent px-3 py-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-lg"
        />
        <div className="flex items-center justify-between gap-3 px-2 pb-1">
          <p className={cn("text-xs", repoInvalid ? "text-severity-critical" : "text-muted-foreground")} aria-live="polite">
            {repoInvalid && liveSite
              ? <>That looks like a live site. <Link to={`/free-check?url=${encodeURIComponent(text.trim())}`} className="font-medium text-primary hover:underline">Check it for free</Link>, or paste a GitHub link.</>
              : repoInvalid
              ? "Use a link like github.com/owner/repository"
              : kind === "build"
                ? "Free to start. No credit card."
                : "Works with apps from Lovable, Bolt, Replit, v0 and GitHub."}
          </p>
          <button
            type="submit"
            disabled={!ready}
            aria-label={kind === "build" ? "Start building" : "Check my app"}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-[opacity,transform] hover:scale-105 disabled:opacity-35 disabled:hover:scale-100"
          >
            <ArrowUp className="size-5" aria-hidden />
          </button>
        </div>
      </form>
      <div className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Try an idea">
        {ideaChips.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => {
              setKind(c.kind);
              setText(c.text);
              requestAnimationFrame(() => ref.current?.focus());
            }}
            className="rounded-pill border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-foreground"
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
