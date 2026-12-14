import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { peekPendingStart, takePendingStart } from "@/lib/pending-start";
import { useNavigate } from "react-router-dom";
import { ArrowUp, Coins, Paperclip, X } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Select, Skeleton } from "@/components/ui/primitives";
import { Accordion, AccordionItem } from "@/components/ui/overlays";
import { Tooltip, TooltipProvider } from "@/components/ui/menus";
import { useCreateProject, useRecentPrompts } from "@/features/app/queries";
import { isEnabled } from "@/config/flags";
import { timeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import { projectTemplate } from "@/content/template-documents";
import { ScreenshotPreview, ScreenshotStart, toThumbnail, type Screenshot } from "./ScreenshotStart";
import { useStrings } from "@/i18n";

function estimateCredits(prompt: string, planFirst: boolean, files: number, screenshot: boolean) {
  const words = prompt.trim().split(/\s+/).filter(Boolean).length;
  const base = words > 40 ? 4 : words > 15 ? 3 : 2;
  // Reading a screenshot costs a little more than text alone.
  return Math.max(1, base + Math.min(files, 2) + (screenshot ? 2 : 0) - (planFirst ? 1 : 0));
}

/** "bakery-home.png" -> "Bakery Home"; screenshots named like "Screenshot 2026..." get no name. */
function nameFromFile(fileName: string) {
  const base = fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
  if (!base || /^(screenshot|image|img|pasted)/i.test(base) || /^\d/.test(base)) return undefined;
  return base.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40);
}

/** Map everyday words to the closest starter design. */
function designHint(text: string) {
  if (/bakery|cake|cafe|café|food|restaurant|menu|kitchen|tiffin/i.test(text)) return "restaurant";
  if (/clinic|salon|spa|appointment|doctor/i.test(text)) return "booking";
  if (/course|class|lesson|tutor/i.test(text)) return "course";
  return text;
}

export default function NewAppPage() {
  const tr = useStrings().newApp;
  const examples = tr.examples;
  const navigate = useNavigate();
  const create = useCreateProject();
  const prompts = useRecentPrompts();
  // An idea typed on the landing page arrives here after sign-up.
  const [prompt, setPrompt] = useState(() => (peekPendingStart()?.kind === "build" ? peekPendingStart()!.text : ""));
  useEffect(() => void takePendingStart("build"), []);
  const [files, setFiles] = useState<File[]>([]);
  const [shot, setShot] = useState<Screenshot | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [planFirst, setPlanFirst] = useState(false);
  const [platform, setPlatform] = useState<"web" | "pwa">("web");
  const [exampleIndex, setExampleIndex] = useState(0);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prompt) return;
    const id = setInterval(() => setExampleIndex((i) => (i + 1) % examples.length), 3000);
    return () => clearInterval(id);
  }, [prompt, examples.length]);

  // Autosize the textarea.
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [prompt]);

  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    setFiles((f) => [...f, ...picked].slice(0, 5));
    e.target.value = "";
  };

  const canCreate = !!prompt.trim() || !!shot;

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!canCreate || create.isPending || preparing) return;
    if (!shot) {
      create.mutate({ prompt, platform, planFirst }, { onSuccess: (p) => navigate(`/app/projects/${p.id}`, { state: { firstPrompt: prompt.trim(), planFirst } }) });
      return;
    }
    setPreparing(true);
    const image = shot.kind === "image" ? await toThumbnail(shot.file) : undefined;
    setPreparing(false);
    create.mutate(
      {
        prompt,
        platform,
        planFirst,
        name: nameFromFile(shot.file.name),
        templateId: projectTemplate("new", designHint(`${prompt} ${shot.file.name}`)),
        startedFrom: { kind: shot.kind === "figma" ? "figma" : "screenshot", fileName: shot.file.name, prompt: prompt.trim() || undefined, image, link: shot.link },
      },
      { onSuccess: (p) => navigate(`/app/projects/${p.id}`) },
    );
  };

  const removeShot = () => {
    if (shot?.url) URL.revokeObjectURL(shot.url);
    setShot(null);
  };

  const credits = estimateCredits(prompt, planFirst, files.length, !!shot);

  return (
    <TooltipProvider>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
        <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
        <h1 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">{tr.title}</h1>
        <p className="mt-2 text-center text-muted-foreground">{tr.intro}</p>

        <form onSubmit={submit} className="mt-8 rounded-card border bg-background p-3 shadow-soft focus-within:ring-2 focus-within:ring-ring">
          {shot && <ScreenshotPreview shot={shot} onRemove={removeShot} />}
          <label htmlFor="new-prompt" className="sr-only">
            {shot ? tr.differentLabel(shot.kind === "figma") : tr.promptLabel}
          </label>
          <textarea
            id="new-prompt"
            ref={textRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
            rows={3}
            placeholder={shot ? tr.differentPlaceholder : examples[exampleIndex]}
            className="w-full resize-none bg-transparent px-2 py-1 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-2 px-2 pb-2" aria-label={tr.attachments}>
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-1 rounded-pill border bg-surface py-0.5 pl-3 pr-1 text-xs">
                  <span className="max-w-40 truncate">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((all) => all.filter((_, n) => n !== i))}
                    className="flex size-6 items-center justify-center rounded-full hover:bg-muted"
                    aria-label={tr.remove(f.name)}
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <input ref={fileRef} type="file" accept=".pdf,.txt,.md" multiple hidden onChange={onFiles} />
            <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()} aria-label={tr.attachNotes}>
              <Paperclip aria-hidden /> <span className="hidden sm:inline">{tr.attachShort}</span>
            </Button>
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-input px-2 text-sm">
              <input type="checkbox" role="switch" checked={planFirst} onChange={(e) => setPlanFirst(e.target.checked)} className="peer sr-only" />
              <span className="relative h-5 w-9 rounded-pill bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring" aria-hidden>
                <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", planFirst ? "left-[18px]" : "left-0.5")} />
              </span>
              {tr.planFirst}
            </label>
            <Select aria-label={tr.platform} value={platform} onChange={(e) => setPlatform(e.target.value as "web" | "pwa")} className="h-9 w-auto">
              <option value="web">{tr.platforms.web}</option>
              <option value="pwa">{tr.platforms.pwa}</option>
              <option value="native" disabled={!isEnabled("nativeMobile")}>
                {tr.platforms.native}
              </option>
            </Select>
            <Tooltip content={tr.estimateHint}>
              <span tabIndex={0} className="ml-auto inline-flex items-center gap-1 rounded-pill bg-muted px-2.5 py-1 text-xs font-medium" aria-live="polite">
                <Coins className="size-3.5" aria-hidden /> {tr.about(credits)}
              </span>
            </Tooltip>
            <Button type="submit" size="icon" disabled={!canCreate} loading={create.isPending || preparing} aria-label={tr.create}>
              {!create.isPending && !preparing && <ArrowUp aria-hidden />}
            </Button>
          </div>
        </form>
        <p className="mt-2 text-center text-xs text-muted-foreground">{tr.shortcut}</p>
        {!shot && <ScreenshotStart onPick={setShot} />}

        <div className="mt-6 flex flex-wrap justify-center gap-2" aria-label={tr.fromTemplate}>
          {tr.chips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                setPrompt(c.prompt);
                textRef.current?.focus();
              }}
              className="min-h-9 rounded-pill border bg-background px-3 text-sm hover:border-primary/60 hover:text-primary"
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <section aria-labelledby="recent-prompts">
            <h2 id="recent-prompts" className="mb-3 font-semibold">
              {tr.recent}
            </h2>
            {prompts.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : prompts.isError ? (
              <p className="text-sm text-muted-foreground">
                {tr.recentFailed}{" "}
                <button type="button" className="font-medium text-primary hover:underline" onClick={() => prompts.refetch()}>
                  {tr.tryAgain}
                </button>
              </p>
            ) : prompts.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr.recentEmpty}</p>
            ) : (
              <ul className="space-y-2">
                {prompts.data.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setPrompt(p.text)} className="w-full rounded-input border p-3 text-left text-sm hover:border-primary/60">
                      <span className="line-clamp-2">{p.text}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{timeAgo(p.at)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="prompt-tips">
            <h2 id="prompt-tips" className="mb-1 font-semibold">
              {tr.tipsTitle}
            </h2>
            <Accordion type="single" collapsible>
              {tr.tips.map((t) => (
                <AccordionItem key={t.q} value={t.q} title={t.q}>
                  {t.a}
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
      </div>
    </TooltipProvider>
  );
}
