import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CheckCircle2, Paperclip, Search, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Skeleton, Textarea } from "@/components/ui/primitives";
import { EmptyState, ErrorState, PageHeader } from "@/components/app/states";
import { helpService, statusService, SUPPORT_FILE_LIMIT, SUPPORT_FILE_TYPES } from "@/services";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { HelpArticle } from "@/types";
import { useStrings } from "@/i18n";

const categories: ("All" | HelpArticle["category"])[] = ["All", "Getting started", "Importing apps", "Launch Check", "Billing", "Publishing"];

function StatusLine() {
  const tr = useStrings().help;
  const { data, isPending } = useQuery({ queryKey: ["system-status"], queryFn: statusService.get, staleTime: 60_000 });
  const ok = data?.state === "operational";
  return (
    <span className="flex items-center gap-2 text-sm" role="status">
      <span className={cn("size-2.5 rounded-full", isPending ? "bg-muted" : ok ? "bg-severity-pass" : "bg-severity-medium")} aria-hidden />
      {isPending ? tr.checking : data?.message}
      <Link to="/status" className="text-primary underline-offset-4 hover:underline">Status page</Link>
    </span>
  );
}

function ArticleView({ article, onBack }: { article: HelpArticle; onBack: () => void }) {
  const tr = useStrings().help;
  const [vote, setVote] = useState<boolean | null>(null);
  const send = (helpful: boolean) => {
    setVote(helpful);
    helpService.sendFeedback(article.id, helpful).catch(() => undefined);
  };
  return (
    <Card className="p-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden /> {tr.allArticles}</button>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-primary">{article.category}</p>
      <h2 className="mt-1 text-2xl font-bold">{article.title}</h2>
      <p className="mt-2 text-muted-foreground">{article.summary}</p>
      <div className="mt-6 space-y-5">
        {article.sections.map((s) => (
          <section key={s.heading}>
            <h3 className="font-semibold">{s.heading}</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">{s.body}</p>
          </section>
        ))}
      </div>
      <div className="mt-8 border-t pt-4" aria-live="polite">
        {vote === null ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {tr.helpful}
            <Button size="sm" variant="secondary" onClick={() => send(true)}><ThumbsUp aria-hidden /> {tr.yes}</Button>
            <Button size="sm" variant="secondary" onClick={() => send(false)}><ThumbsDown aria-hidden /> {tr.no}</Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{vote ? tr.thanks : tr.thanksMissing}</p>
        )}
      </div>
    </Card>
  );
}

function ContactForm() {
  const tr = useStrings().help.contact;
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const valid = subject.trim().length >= 3 && message.trim().length >= 10;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      const res = await helpService.contactSupport({ subject: subject.trim(), message: message.trim(), attachments: files });
      setTicket(res.ticketId);
    } catch (err) {
      // The server explains what to fix (file type, size); anything else gets the general message.
      toast.error(err instanceof ApiError && err.status === 400 ? err.message : tr.failed);
    } finally {
      setBusy(false);
    }
  };

  if (ticket) {
    return (
      <div role="status" className="py-6 text-center">
        <CheckCircle2 className="mx-auto size-8 text-severity-pass" aria-hidden />
        <p className="mt-2 font-semibold">{tr.sent}</p>
        <p className="text-sm text-muted-foreground">{tr.reference(ticket)}</p>
        <Button size="sm" variant="ghost" className="mt-3" onClick={() => (setTicket(null), setSubject(""), setMessage(""), setFiles([]))}>{tr.another}</Button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="sup-subject" label={tr.subject}><Input id="sup-subject" value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
      <Field id="sup-message" label={tr.message} error={message && message.trim().length < 10 ? tr.moreDetail : undefined}>
        <Textarea id="sup-message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <div>
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept={SUPPORT_FILE_TYPES}
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            const tooBig = picked.filter((f) => f.size > SUPPORT_FILE_LIMIT);
            if (tooBig.length) toast.error(tr.tooBig(tooBig.map((f) => f.name).join(", ")));
            setFiles((f) => [...f, ...picked.filter((x) => x.size <= SUPPORT_FILE_LIMIT)].slice(0, 5));
            e.target.value = "";
          }}
        />
        <Button type="button" size="sm" variant="ghost" onClick={() => fileRef.current?.click()}><Paperclip aria-hidden /> {tr.attach}</Button>
        {files.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-1 rounded-pill border py-0.5 pl-2.5 pr-1 text-xs">
                {f.name}
                <button type="button" onClick={() => setFiles((all) => all.filter((_, n) => n !== i))} className="flex size-5 items-center justify-center rounded-full hover:bg-muted" aria-label={tr.remove(f.name)}><X className="size-3" aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button type="submit" disabled={!valid} loading={busy}>{tr.send}</Button>
    </form>
  );
}

export default function HelpPage() {
  const tr = useStrings().help;
  const [params, setParams] = useSearchParams();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["help-articles"], queryFn: helpService.listArticles });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const articleId = params.get("article");
  const article = data?.find((a) => a.id === articleId);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((a) => (category === "All" || a.category === category) && (!q || `${a.title} ${a.summary} ${a.sections.map((s) => s.body).join(" ")}`.toLowerCase().includes(q)));
  }, [data, query, category]);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <PageHeader title={tr.title} description={<StatusLine />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          {article ? (
            <ArticleView article={article} onBack={() => setParams({})} />
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <label htmlFor="help-search" className="sr-only">{tr.search}</label>
                <Input id="help-search" type="search" placeholder={tr.searchPlaceholder} className="h-12 pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={tr.category}>
                {categories.map((c) => (
                  <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn("min-h-9 rounded-pill border px-3 text-sm", category === c ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/60")}>{c === "All" ? tr.all : c}</button>
                ))}
              </div>
              <p className="sr-only" aria-live="polite">{tr.shown(list.length)}</p>
              {isPending ? (
                <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
              ) : isError ? (
                <ErrorState onRetry={() => refetch()} />
              ) : list.length === 0 ? (
                <EmptyState title={tr.noMatchTitle} body={tr.noMatchBody} />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {list.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => setParams({ article: a.id })} className="flex h-full w-full gap-3 rounded-card border bg-background p-4 text-left shadow-soft hover:border-primary/60">
                        <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                        <span><span className="block text-xs text-muted-foreground">{a.category}</span><span className="block font-semibold">{a.title}</span><span className="mt-1 block text-sm text-muted-foreground">{a.summary}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold">{tr.contact.title}</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">{tr.contact.reply}</p>
            <ContactForm />
          </Card>
        </aside>
      </div>
    </div>
  );
}
