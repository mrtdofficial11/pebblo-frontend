import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { EmptyState, ErrorState, PageHeader } from "@/components/app/states";
import { useSession } from "@/hooks/use-session";
import { COMPONENT_NAMES, statusService, type Incident, type IncidentImpact, type IncidentStatus, type StatusComponentId } from "@/services";
import { IMPACT_WORDS, IncidentCard, STATUS_WORDS } from "./status-ui";

const IDS = Object.keys(COMPONENT_NAMES) as StatusComponentId[];
const errText = (e: unknown) => (e instanceof Error ? e.message : "That did not work. Try again.");

function ComponentPicker({ value, onChange, name }: { value: StatusComponentId[]; onChange: (v: StatusComponentId[]) => void; name: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Affected parts</legend>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {IDS.map((id) => (
          <label key={id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={name}
              className="size-4 accent-[hsl(var(--primary))]"
              checked={value.includes(id)}
              onChange={(e) => onChange(e.target.checked ? [...value, id] : value.filter((x) => x !== id))}
            />
            {COMPONENT_NAMES[id]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function NewIncidentForm() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [impact, setImpact] = useState<IncidentImpact>("minor");
  const [status, setStatus] = useState<Exclude<IncidentStatus, "resolved">>("investigating");
  const [components, setComponents] = useState<StatusComponentId[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const create = useMutation({
    mutationFn: statusService.createIncident,
    onSuccess: () => {
      toast.success("Posted on the status page.");
      setTitle("");
      setMessage("");
      setComponents([]);
      setImpact("minor");
      setStatus("investigating");
      qc.invalidateQueries({ queryKey: ["status-page"] });
    },
    onError: (e) => setError(errText(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    if (title.trim().length < 3) return setError("Give it a short title.");
    if (!components.length) return setError("Pick at least one affected part.");
    if (!message.trim()) return setError("Write what people should know.");
    create.mutate({ title: title.trim(), impact, status, components, message: message.trim() });
  };
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Report a new incident</h2>
      <p className="mt-1 text-sm text-muted-foreground">It shows on the public status page at once. Write for customers: what is affected and what they can do.</p>
      <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
        <Field id="inc-title" label="Title">
          <Input id="inc-title" value={title} maxLength={140} placeholder="Published apps load slowly" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="inc-impact" label="Impact" hint="Critical shows the parts as down; minor and major, as degraded.">
            <Select id="inc-impact" value={impact} onChange={(e) => setImpact(e.target.value as IncidentImpact)}>
              {(["minor", "major", "critical"] as const).map((i) => (
                <option key={i} value={i}>{IMPACT_WORDS[i]}</option>
              ))}
            </Select>
          </Field>
          <Field id="inc-status" label="Status">
            <Select id="inc-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              {(["investigating", "identified", "monitoring"] as const).map((s) => (
                <option key={s} value={s}>{STATUS_WORDS[s]}</option>
              ))}
            </Select>
          </Field>
        </div>
        <ComponentPicker value={components} onChange={setComponents} name="new-components" />
        <Field id="inc-message" label="First update">
          <Textarea id="inc-message" rows={3} maxLength={5000} value={message} placeholder="Some published apps show an error page. We are looking into it." onChange={(e) => setMessage(e.target.value)} />
        </Field>
        {error && <p role="alert" className="text-sm font-medium text-severity-critical">{error}</p>}
        <Button type="submit" loading={create.isPending}>Post incident</Button>
      </form>
    </Card>
  );
}

function UpdateForm({ incident }: { incident: Incident }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<IncidentStatus>(incident.status === "investigating" ? "identified" : incident.status === "identified" ? "monitoring" : "resolved");
  const [impact, setImpact] = useState<IncidentImpact>(incident.impact);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const refresh = () => qc.invalidateQueries({ queryKey: ["status-page"] });
  const update = useMutation({
    mutationFn: () => statusService.addUpdate(incident.id, { status, message: message.trim(), ...(impact !== incident.impact ? { impact } : {}) }),
    onSuccess: () => {
      toast.success(status === "resolved" ? "Marked resolved." : "Update posted.");
      setMessage("");
      refresh();
    },
    onError: (e) => setError(errText(e)),
  });
  const remove = useMutation({
    mutationFn: () => statusService.deleteIncident(incident.id),
    onSuccess: () => {
      toast.success("Incident deleted.");
      refresh();
    },
    onError: (e) => toast.error(errText(e)),
  });
  const id = `upd-${incident.id}`;
  return (
    <form
      className="mt-5 space-y-3 border-t pt-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        if (!message.trim()) return setError("Write what people should know.");
        update.mutate();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-status`} label="New status">
          <Select id={`${id}-status`} value={status} onChange={(e) => setStatus(e.target.value as IncidentStatus)}>
            {(["investigating", "identified", "monitoring", "resolved"] as const).map((s) => (
              <option key={s} value={s}>{STATUS_WORDS[s]}</option>
            ))}
          </Select>
        </Field>
        <Field id={`${id}-impact`} label="Impact">
          <Select id={`${id}-impact`} value={impact} onChange={(e) => setImpact(e.target.value as IncidentImpact)}>
            {(["minor", "major", "critical"] as const).map((i) => (
              <option key={i} value={i}>{IMPACT_WORDS[i]}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id={`${id}-message`} label="Update">
        <Textarea id={`${id}-message`} rows={2} maxLength={5000} value={message} placeholder={status === "resolved" ? "Everything works again. Sorry for the trouble." : "We found the cause and are fixing it."} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      {error && <p role="alert" className="text-sm font-medium text-severity-critical">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="submit" size="sm" loading={update.isPending}>{status === "resolved" ? "Resolve" : "Post update"}</Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          loading={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${incident.title}" and all its updates? Only do this for a mistaken post; real incidents should be resolved.`)) remove.mutate();
          }}
        >
          <Trash2 className="size-4" aria-hidden /> Delete
        </Button>
      </div>
    </form>
  );
}

export default function StatusAdminPage() {
  const user = useSession((s) => s.user);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["status-page"], queryFn: statusService.page, enabled: !!user?.staff });

  if (!user?.staff) {
    return (
      <EmptyState title="Only Pebblo staff can post incidents" body="The public status page is open to everyone.">
        <Button asChild variant="secondary">
          <Link to="/status">Open the status page</Link>
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      <Seo title="Status page | Pebblo" description="Post and update incidents on the public status page." />
      <PageHeader
        title="Status page"
        description="Tell customers about problems while you fix them. Automatic checks fill in the uptime bars on their own."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to="/status" target="_blank">
              View public page <ExternalLink className="size-4" aria-hidden />
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <NewIncidentForm />
        <section aria-labelledby="open-heading">
          <h2 id="open-heading" className="font-semibold">Open incidents</h2>
          {isPending ? (
            <Skeleton className="mt-3 h-40 w-full" />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : data.active.length ? (
            <div className="mt-3 space-y-3">
              {data.active.map((i) => (
                <IncidentCard key={i.id} incident={i} names={COMPONENT_NAMES}>
                  <UpdateForm key={i.updates.length} incident={i} />
                </IncidentCard>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Nothing open. Automatic checks look {data.overall === "up" ? "fine" : "unwell: see the public page"}.</p>
          )}
        </section>
      </div>
    </>
  );
}
