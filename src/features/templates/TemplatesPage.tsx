import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Code2, Eye, Layers3, Monitor, Plus, Search, Smartphone, Sparkles, X } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Badge, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { CardsSkeleton, EmptyState, ErrorState } from "@/components/app/states";
import { TemplateArtwork } from "@/components/app/TemplateArtwork";
import { useCreateProject, useTemplates } from "@/features/app/queries";
import { templateDocument } from "@/content/template-documents";
import { cn } from "@/lib/utils";
import type { Template } from "@/types";
import { useStrings } from "@/i18n";
import { site } from "@/config/site";

const categories = ["All", "Business", "Commerce", "Personal", "Internal tools", "Content"] as const;

function TemplatePreview({ template, onClose }: { template: Template; onClose: () => void }) {
  const t = useStrings().templates;
  const pv = t.preview;
  const create = useCreateProject();
  const navigate = useNavigate();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const html = useMemo(() => templateDocument(template.id), [template.id]);
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !create.isPending) onClose(); }}>
      <DialogContent className="max-w-6xl overflow-y-auto p-0" onEscapeKeyDown={(e) => { if (create.isPending) e.preventDefault(); }} onPointerDownOutside={(e) => { if (create.isPending) e.preventDefault(); }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 pr-14">
          <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Layers3 className="size-4" aria-hidden /></span><div><DialogTitle>{template.name}</DialogTitle><p className="text-xs text-muted-foreground">{pv.subtitle}</p></div></div>
          <div className="flex gap-1 rounded-xl bg-muted p-1" aria-label={pv.device}>
            {(["desktop", "mobile"] as const).map((d) => <button key={d} type="button" aria-label={pv.devicePreview(pv.devices[d])} aria-pressed={device === d} onClick={() => setDevice(d)} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium", device === d ? "bg-background text-primary shadow-sm" : "text-muted-foreground")}>{d === "desktop" ? <Monitor className="size-4" aria-hidden /> : <Smartphone className="size-4" aria-hidden />}{pv.devices[d]}</button>)}
          </div>
        </div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0 bg-muted/60 p-3 sm:p-6"><div className={cn("mx-auto overflow-hidden rounded-xl border bg-white shadow-soft transition-[max-width]", device === "mobile" ? "max-w-[390px]" : "max-w-full")}><iframe title={pv.live(template.name)} srcDoc={html} sandbox="allow-scripts allow-forms" className="h-[480px] w-full border-0 sm:h-[560px]" /></div></div>
          <aside className="flex flex-col border-t p-6 lg:border-l lg:border-t-0">
            <Badge tone="primary" className="self-start">{template.category}</Badge><h3 className="mt-5 text-2xl font-semibold leading-tight tracking-tight">{t.editorial[template.id]}</h3><DialogDescription className="mt-3 leading-relaxed">{template.description}</DialogDescription>
            <p className="mb-3 mt-7 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{pv.inside}</p>
            <ul className="space-y-3">{template.features.map((f) => <li key={f} className="flex gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{f}</li>)}</ul>
            <div className="mt-7 flex items-center gap-2 border-t pt-5 text-xs text-muted-foreground"><Code2 className="size-4" aria-hidden />{pv.source}</div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{pv.note}</p>
            <Button className="mt-6 w-full" loading={create.isPending} onClick={() => create.mutate({ name: template.name, prompt: template.prompt, templateId: template.id }, { onSuccess: (p) => navigate(`/app/projects/${p.id}`) })}><Plus aria-hidden />{pv.use}</Button>
            {create.isError && <p role="alert" className="mt-3 text-sm text-severity-critical">{pv.failed}</p>}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TemplatesPage() {
  const tr = useStrings().templates;
  const { data, isPending, isError, refetch } = useTemplates();
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Template | null>(null);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((t) => (category === "All" || t.category === category) && (!q || `${t.name} ${t.description} ${t.tags.join(" ")}`.toLowerCase().includes(q)));
  }, [data, category, query]);
  const featured = data?.find((t) => t.id === "t_shop");
  return (
    <div className="template-gallery mx-auto max-w-[1440px] space-y-8 p-4 sm:p-7 lg:p-9">
      <Seo title={tr.seoTitle} description={tr.seoDesc} noindex />
      <header className="flex flex-wrap items-center justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><Layers3 className="size-4" aria-hidden />{tr.eyebrow}</div><h1 className="text-3xl font-bold tracking-[-0.045em] sm:text-4xl">{tr.title}</h1><p className="mt-3 text-sm text-muted-foreground sm:text-base">{tr.intro}</p></div><Button variant="secondary" asChild><Link to="/app/new"><Plus aria-hidden />{tr.fromScratch}</Link></Button></header>
      <section className="template-feature relative overflow-hidden rounded-[24px] border border-white/10">
        <div className="relative z-10 max-w-xl p-7 sm:p-10 lg:w-1/2"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-violet-100"><Sparkles className="size-3.5" aria-hidden />{tr.featureBadge}</span><h2 className="mt-5 text-3xl font-semibold leading-[1.12] tracking-[-0.04em] text-white sm:text-[40px]">{tr.featureTitle}<br /><span className="text-[#c4b6ff]">{tr.featureAccent}</span></h2><p className="mt-4 max-w-sm text-sm leading-relaxed text-violet-100/80">{tr.featureBody}</p><Button variant="inverse" className="mt-6" disabled={!featured} onClick={() => featured && setPreview(featured)}><Eye aria-hidden />{tr.featureCta}</Button></div>
        <div className="template-feature-art pointer-events-none absolute bottom-[-44px] right-[-30px] hidden w-[49%] rotate-[-7deg] rounded-2xl border border-white/20 bg-white/10 p-3 lg:block" aria-hidden><div className="mb-2 flex gap-1.5 p-1"><i className="size-1.5 rounded-full bg-white/40" /><i className="size-1.5 rounded-full bg-white/40" /><i className="size-1.5 rounded-full bg-white/40" /></div><TemplateArtwork templateId="t_shop" className="aspect-[1.38] rounded-lg" /></div>
      </section>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label={tr.category}>{categories.map((c) => <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className={cn("flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors", category === c ? "border-foreground bg-foreground text-background" : "border-transparent bg-background text-muted-foreground hover:border-border hover:text-foreground")}>{c === "All" ? tr.all : c}{c === "All" && data && <span className={cn("rounded-full px-1.5 text-[10px]", category === c ? "bg-background/20" : "bg-muted")}>{data.length}</span>}</button>)}</div>
        <div className="relative shrink-0 xl:w-64"><Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden /><label htmlFor="tpl-search" className="sr-only">{tr.search}</label><Input id="tpl-search" type="search" placeholder={tr.searchPlaceholder} className="rounded-full bg-background pl-10 pr-10" value={query} onChange={(e) => setQuery(e.target.value)} />{query && <button type="button" onClick={() => setQuery("")} aria-label={tr.clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground"><X className="size-4" aria-hidden /></button>}</div>
      </div>
      {isPending ? <CardsSkeleton count={6} /> : isError ? <ErrorState onRetry={() => refetch()} /> : <>
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold tracking-tight">{tr.heading(category === "All" ? null : category)}</h2><p role="status" className="text-xs text-muted-foreground">{tr.count(list.length, query)}</p></div>
        {list.length === 0 ? <EmptyState title={data?.length === 0 ? tr.comingTitle : tr.noMatchTitle} body={tr.noMatchBody}><Button variant="secondary" onClick={() => { setQuery(""); setCategory("All"); }}>{tr.clearFilters}</Button><Button asChild><Link to="/app/new">{tr.fromScratch}</Link></Button></EmptyState> :
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{list.map((t) => <li key={t.id} className="min-w-0"><button type="button" aria-label={tr.previewOf(t.name)} onClick={() => setPreview(t)} className="template-card group flex h-full w-full flex-col overflow-hidden rounded-[18px] border bg-background text-left transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5">
            <div className="relative w-full overflow-hidden border-b bg-muted p-3 pb-0"><div className="flex h-6 items-center gap-1 rounded-t-lg border border-b-0 bg-background px-2"><i className="size-1 rounded-full bg-muted-foreground/30" /><i className="size-1 rounded-full bg-muted-foreground/30" /><i className="size-1 rounded-full bg-muted-foreground/30" /><span className="ml-2 truncate text-[9px] text-muted-foreground">{t.name.toLowerCase().replaceAll(" ", "-")}.{site.appsDomain}</span></div><TemplateArtwork templateId={t.id} className="aspect-[1.55] border-x" /><span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/10 group-hover:opacity-100 group-focus-visible:opacity-100"><span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg"><Eye className="size-4" aria-hidden />{tr.explore}</span></span></div>
            <span className="flex flex-1 flex-col p-5"><span className="flex items-center justify-between gap-2"><span className="text-base font-semibold tracking-tight">{t.name}</span><span className="text-[11px] text-muted-foreground">{t.category}</span></span><span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{t.description}</span><span className="mt-5 flex items-center justify-between gap-2 border-t pt-4"><span className="flex flex-wrap gap-1.5">{t.tags.map((tag) => <Badge key={tag} className="rounded-md text-[10px] font-medium">{tag}</Badge>)}</span><span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary"><Monitor className="size-3.5" aria-hidden />{tr.responsive}</span></span></span>
          </button></li>)}</ul>}
      </>}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed bg-background/50 p-6"><div className="flex items-center gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" aria-hidden /></span><div><h3 className="font-semibold">{tr.ownTitle}</h3><p className="mt-1 text-sm text-muted-foreground">{tr.ownBody}</p></div></div><Button variant="secondary" asChild><Link to="/app/new">{tr.ownCta}</Link></Button></div>
      {preview && <TemplatePreview key={preview.id} template={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
