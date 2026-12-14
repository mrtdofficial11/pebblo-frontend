import { useEffect, useState } from "react";
import { AlertOctagon, CheckCircle2, Copy, Loader2, Mail, MessageCircle, ScanSearch, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "@/lib/toast";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle, Segmented } from "@/components/ui/overlays";
import { ScorePill } from "@/components/app/badges";
import { keys } from "@/features/app/queries";
import { projectService, publishService, type DomainState, type SiteInfo } from "@/services";
import { trackEvent } from "@/lib/analytics";
import { cn, slugify } from "@/lib/utils";
import { useBuilder } from "../store";
import { site } from "@/config/site";
import { getStrings, useStrings } from "@/i18n";

type Step = "checks" | "domain" | "review" | "publishing" | "done";

function copy(text: string) {
  navigator.clipboard?.writeText(text).then(() => toast.success(getStrings().builderDialogs.publish.copied));
}

export function PublishDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const tr = useStrings().builderDialogs.publish;
  const { project, s, setProject, update, set: setUi, log } = useBuilder();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>("checks");
  const [ack, setAck] = useState(false);
  const [mode, setMode] = useState<"sub" | "custom">("sub");
  const [sub, setSub] = useState("");
  const [avail, setAvail] = useState<"idle" | "checking" | "yes" | "no">("idle");
  const [domain, setDomain] = useState("");
  const [verify, setVerify] = useState<"pending" | "checking" | "verified">("pending");
  const [domainState, setDomainState] = useState<DomainState | null>(null);
  const [siteInfo, setSiteInfo] = useState<SiteInfo | null>(null);
  const [subReason, setSubReason] = useState<string | undefined>();
  const [restoring, setRestoring] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [url, setUrl] = useState("");

  // Reset each time the dialog opens (not when the project object updates mid-publish).
  const projectName = project?.name;
  useEffect(() => {
    if (!open || !projectName) return;
    setStep("checks");
    setAck(false);
    setSub(slugify(projectName).slice(0, 30));
    setVerify("pending");
    setDomainState(null);
    setSiteInfo(null);
    // What is published now: the name already taken by this project, a connected domain, earlier deploys.
    publishService
      .getSite(project!.id)
      .then((info) => {
        setSiteInfo(info);
        if (info.subdomain) setSub(info.subdomain);
        if (info.domain) {
          setDomain(info.domain.domain);
          setDomainState(info.domain);
          setVerify(info.domain.status === "verified" ? "verified" : "pending");
        }
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // A typed domain gets its DNS records from the server (debounced, so each keystroke does not make a new token).
  const domainValid = /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain);
  useEffect(() => {
    if (mode !== "custom" || !domainValid || !project || domainState?.domain === domain) return;
    const id = setTimeout(() => {
      publishService
        .connectDomain(project.id, domain)
        .then((d) => (setDomainState(d), setVerify(d.status === "verified" ? "verified" : "pending")))
        .catch((e) => toast.error(e instanceof Error ? e.message : tr.failed));
    }, 600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain, mode, domainValid]);

  // Debounced subdomain availability check.
  useEffect(() => {
    if (mode !== "sub" || !sub) return setAvail("idle");
    setAvail("checking");
    const id = setTimeout(() => publishService.checkSubdomain(sub, project?.id).then((r) => (setAvail(r.available ? "yes" : "no"), setSubReason(r.reason))), 450);
    return () => clearTimeout(id);
  }, [sub, mode, project?.id]);

  if (!project || !s) return null;
  const critical = s.check?.counts.critical ?? 0;
  const appsDomain = siteInfo?.sitesDomain ?? site.appsDomain;
  const host = mode === "sub" ? `${sub}.${appsDomain}` : domain.trim();
  const domainReady = mode === "sub" ? avail === "yes" && /^[a-z0-9-]{3,}$/.test(sub) : verify === "verified";

  const publish = async () => {
    trackEvent("publish_clicked", { critical });
    setStep("publishing");
    try {
      const res = await publishService.publish(project.id, mode === "sub" ? { kind: "sub", subdomain: sub } : { kind: "custom", domain }, setProgress);
      setProgress(4);
      const updated = publishService.serverUpdatesProject ? await projectService.get(project.id) : await projectService.update(project.id, { status: "live", liveUrl: res.url });
      if (updated) setProject(updated);
      update((d) => (d.publish = { url: res.url, at: new Date().toISOString() }));
      log("info", tr.published(res.url), "publish");
      qc.invalidateQueries({ queryKey: keys.projects });
      setUrl(res.url);
      setStep("done");
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : tr.failed);
      setStep("review");
    }
  };

  /** Puts an earlier deploy back live (API mode keeps the last 20). */
  const restore = async (deployId: string) => {
    setRestoring(deployId);
    try {
      await publishService.rollback(project.id, deployId);
      const [info, updated] = await Promise.all([publishService.getSite(project.id), projectService.get(project.id)]);
      setSiteInfo(info);
      if (updated) setProject(updated);
      qc.invalidateQueries({ queryKey: keys.projects });
      toast.success(tr.restored);
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : tr.failed);
    } finally {
      setRestoring(null);
    }
  };

  const unpublish = async () => {
    await publishService.unpublish(project.id);
    const updated = publishService.serverUpdatesProject ? await projectService.get(project.id) : await projectService.update(project.id, { status: "draft", liveUrl: undefined });
    if (updated) setProject(updated);
    qc.invalidateQueries({ queryKey: keys.projects });
    toast.success(tr.unpublished, { description: tr.unpublishedNote });
    onOpenChange(false);
  };

  const dns = domainState?.domain === domain ? domainState.records : [];
  const check = domainState?.domain === domain ? domainState.lastCheck : undefined;
  const earlier = siteInfo?.deploys.filter((d) => !d.live).slice(0, 5) ?? [];

  return (
    <Dialog open={open} onOpenChange={(o) => step !== "publishing" && onOpenChange(o)}>
      <DialogContent className="max-w-xl">
        <DialogTitle>{step === "done" ? tr.liveTitle : tr.title}</DialogTitle>
        {!["publishing", "done"].includes(step) && (
          <ol className="mt-3 flex gap-2 text-xs" aria-label={tr.steps}>
            {(["checks", "domain", "review"] as const).map((k, i) => (
              <li key={k} aria-current={step === k ? "step" : undefined} className={cn("flex-1 rounded-pill py-1 text-center font-medium", step === k ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {i + 1}. {tr.stepNames[k]}
              </li>
            ))}
          </ol>
        )}

        {step === "checks" && (
          <div className="mt-5 space-y-4">
            {!s.check ? (
              <div className="rounded-card border p-4">
                <p className="font-semibold">{tr.notScanned}</p>
                <p className="mt-1 text-sm text-muted-foreground">{tr.notScannedBody}</p>
                <Button size="sm" className="mt-3" onClick={() => (onOpenChange(false), setUi({ tab: "check" }))}>
                  <ScanSearch aria-hidden /> {tr.runFirst}
                </Button>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm">{tr.latest} <ScorePill score={s.check.score} /></p>
            )}
            {critical > 0 && (
              <div className="rounded-card border border-severity-critical/40 bg-severity-critical/5 p-4" role="alert">
                <p className="flex items-center gap-2 font-semibold text-severity-critical">
                  <AlertOctagon className="size-4" aria-hidden /> {tr.critical(critical)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{tr.criticalBody}</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => (onOpenChange(false), setUi({ tab: "check" }))}>
                  {tr.review}
                </Button>
                <label className="mt-3 flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-0.5" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                  {tr.ack}
                </label>
              </div>
            )}
            {siteInfo?.live && earlier.length > 0 && (
              <div className="rounded-card border p-4">
                <p className="font-semibold">{tr.earlier}</p>
                <ul className="mt-2 divide-y text-sm">
                  {earlier.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 truncate">{d.summary ?? tr.untitled} <span className="text-muted-foreground">· {new Date(d.createdAt).toLocaleString()}</span></span>
                      <Button size="sm" variant="secondary" loading={restoring === d.id} disabled={!!restoring} onClick={() => restore(d.id)}>{tr.restore}</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-between gap-2">
              {project.status === "live" ? <Button variant="ghost" onClick={unpublish}>{tr.unpublish}</Button> : <span />}
              <Button onClick={() => setStep("domain")} disabled={critical > 0 && !ack}>
                {critical > 0 ? tr.anyway : s.check ? tr.continue : tr.skip}
              </Button>
            </div>
          </div>
        )}

        {step === "domain" && (
          <div className="mt-5 space-y-4">
            <Segmented<"sub" | "custom"> label={tr.domainType} value={mode} onChange={setMode} options={[{ value: "sub", label: tr.freeSub }, { value: "custom", label: tr.custom }]} />
            {mode === "sub" ? (
              <Field id="pub-sub" label={tr.subdomain} hint={tr.subHint}>
                <div className="flex items-center rounded-input border focus-within:ring-2 focus-within:ring-ring">
                  <input id="pub-sub" value={sub} onChange={(e) => setSub(slugify(e.target.value))} className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none focus-visible:ring-0 focus-visible:ring-offset-0" />
                  <span className="pr-3 text-sm text-muted-foreground">.{appsDomain}</span>
                </div>
                <p className="flex items-center gap-1 text-xs" aria-live="polite">
                  {avail === "checking" && <><Loader2 className="size-3 animate-spin" aria-hidden /> {tr.checking}</>}
                  {avail === "yes" && <span className="flex items-center gap-1 text-severity-pass"><CheckCircle2 className="size-3" aria-hidden /> {tr.available}</span>}
                  {avail === "no" && <span className="flex items-center gap-1 text-severity-critical"><XCircle className="size-3" aria-hidden /> {subReason ?? tr.taken}</span>}
                </p>
              </Field>
            ) : (
              <div className="space-y-3">
                <Field id="pub-domain" label={tr.yourDomain}>
                  <Input id="pub-domain" placeholder="www.yoursalon.in" value={domain} onChange={(e) => (setDomain(e.target.value.trim().toLowerCase()), setVerify("pending"))} />
                </Field>
                {domainValid && dns.length === 0 && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-3 animate-spin" aria-hidden /> {tr.gettingRecords}</p>}
                {domainValid && dns.length > 0 && (
                  <>
                    <p className="text-sm text-muted-foreground">{tr.addRecords}</p>
                    <div className="overflow-x-auto rounded-input border">
                      <table className="w-full font-mono text-xs">
                        <thead className="bg-surface font-sans text-muted-foreground"><tr><th scope="col" className="p-2 text-left">{tr.cols.type}</th><th scope="col" className="p-2 text-left">{tr.cols.name}</th><th scope="col" className="p-2 text-left">{tr.cols.value}</th><th scope="col" className="p-2"><span className="sr-only">{tr.cols.copy}</span></th></tr></thead>
                        <tbody>
                          {dns.map((r) => (
                            <tr key={`${r.type}-${r.name}`} className="border-t">
                              <td className="p-2">{r.type}</td><td className="p-2">{r.name}</td><td className="p-2">{r.value}</td>
                              <td className="p-2"><button type="button" onClick={() => copy(r.value)} aria-label={tr.copyValue(r.type)}><Copy className="size-3.5" aria-hidden /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={verify === "checking"}
                        onClick={() => {
                          setVerify("checking");
                          publishService
                            .verifyDomain(project.id, domain)
                            .then((d) => (setDomainState(d), setVerify(d.status === "verified" ? "verified" : "pending")))
                            .catch((e) => (setVerify("pending"), toast.error(e instanceof Error ? e.message : tr.failed)));
                        }}
                      >
                        {tr.verify}
                      </Button>
                      <span className={cn("text-sm font-medium", verify === "verified" ? "text-severity-pass" : "text-severity-medium")} aria-live="polite">
                        {verify === "verified" ? tr.verified : verify === "checking" ? tr.checkingDns : tr.pending}
                      </span>
                    </div>
                    {verify === "pending" && check && (
                      <ul className="space-y-1 text-xs text-muted-foreground" aria-live="polite">
                        {check.ownership !== "ok" && <li>{tr.txtMissing}</li>}
                        {check.routing === "missing" && <li>{tr.routeMissing}</li>}
                        {check.routing === "wrong" && <li>{tr.routeWrong(check.found ?? "")}</li>}
                        <li>{tr.dnsSlow}</li>
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}
            <div className="flex justify-between">
              <Button variant="secondary" onClick={() => setStep("checks")}>{tr.back}</Button>
              <Button disabled={!domainReady} onClick={() => setStep("review")}>{tr.continue}</Button>
            </div>
          </div>
        )}

        {step === "review" && (
          <div className="mt-5 space-y-4">
            <dl className="divide-y rounded-input border text-sm">
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.project}</dt><dd className="font-medium">{project.name}</dd></div>
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.address}</dt><dd className="font-mono">{host}</dd></div>
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.launchCheck}</dt><dd>{s.check ? <ScorePill score={s.check.score} /> : tr.notScannedShort}</dd></div>
              <div className="flex justify-between p-3"><dt className="text-muted-foreground">{tr.version}</dt><dd>{s.versions[0]?.summary}</dd></div>
            </dl>
            <div className="flex justify-between">
              <Button variant="secondary" onClick={() => setStep("domain")}>{tr.back}</Button>
              <Button onClick={publish}>{tr.title}</Button>
            </div>
          </div>
        )}

        {step === "publishing" && (
          <ol className="mt-5 space-y-2" aria-live="polite">
            {tr.progress.map((label, i) => (
              <li key={label} className="flex items-center gap-2 rounded-input border p-3 text-sm">
                {i < progress ? <CheckCircle2 className="size-4 text-severity-pass" aria-hidden /> : i === progress ? <Loader2 className="size-4 animate-spin text-primary" aria-hidden /> : <span className="size-4 rounded-full border" aria-hidden />}
                {label}
              </li>
            ))}
          </ol>
        )}

        {step === "done" && (
          <div className="mt-4 space-y-4 text-center">
            <DialogDescription>{tr.anyone}</DialogDescription>
            <div className="flex items-center gap-2 rounded-input border bg-surface p-2">
              <a href={url} target="_blank" rel="noreferrer" className="flex-1 truncate text-left font-mono text-sm text-primary hover:underline">{url}</a>
              <Button size="sm" variant="secondary" onClick={() => copy(url)}><Copy aria-hidden /> {tr.copy}</Button>
            </div>
            <div className="mx-auto w-fit rounded-input bg-white p-3"><QRCodeSVG value={url} size={132} aria-label={tr.qr(url)} /></div>
            <div className="flex justify-center gap-2">
              <Button size="sm" variant="secondary" asChild><a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden /> {tr.whatsapp}</a></Button>
              <Button size="sm" variant="secondary" asChild><a href={`mailto:?subject=${encodeURIComponent(project.name)}&body=${encodeURIComponent(url)}`}><Mail aria-hidden /> {tr.email}</a></Button>
            </div>
            <Button className="w-full" onClick={() => onOpenChange(false)}>{tr.done}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
