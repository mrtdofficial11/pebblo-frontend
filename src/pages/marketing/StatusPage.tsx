import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";
import { useSession } from "@/hooks/use-session";
import { statusService, COMPONENT_NAMES } from "@/services";
import { cn } from "@/lib/utils";
import { HEALTH, HealthLabel, IncidentCard, Legend, UptimeBars } from "@/features/status/status-ui";

const HEADLINE = { up: "All systems normal", degraded: "Some systems have problems", down: "Some systems are down" } as const;

export default function StatusPage() {
  const user = useSession((s) => s.user);
  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ["status-page"],
    queryFn: statusService.page,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  return (
    <>
      <Seo title="Status | Pebblo" description="Whether Pebblo's dashboard, AI builder, Launch Check, published apps, email and billing are working, with 90 days of uptime and incident history." />
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Status</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Pebblo status</h1>
          </div>
          {user?.staff && (
            <Button asChild variant="secondary" size="sm">
              <Link to="/app/status">Post an incident</Link>
            </Button>
          )}
        </div>

        {isPending ? (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
        ) : isError ? (
          <Card className="mt-8 p-6" role="alert">
            <p className="font-semibold">We could not load the status right now.</p>
            <p className="mt-1 text-sm text-muted-foreground">That may itself mean a problem on our side. Try again in a minute.</p>
            <Button className="mt-4" variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
              Try again
            </Button>
          </Card>
        ) : (
          <>
            <div
              className={cn(
                "mt-8 flex items-center gap-3 rounded-card border p-5",
                data.overall === "up" ? "border-severity-pass/40 bg-severity-pass/5" : data.overall === "degraded" ? "border-severity-medium/50 bg-severity-medium/10" : "border-severity-critical/50 bg-severity-critical/10",
              )}
              role="status"
            >
              {(() => {
                const H = HEALTH[data.overall];
                return <H.icon className={cn("size-7 shrink-0", H.text)} aria-hidden />;
              })()}
              <div className="flex-1">
                <p className="text-lg font-semibold">{HEADLINE[data.overall]}</p>
                <p className="text-xs text-muted-foreground">
                  Checked <time dateTime={data.updatedAt}>{new Date(data.updatedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</time>. This page refreshes every minute.
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Refresh now" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={cn("size-4", isFetching && "animate-spin")} aria-hidden />
              </Button>
            </div>

            {data.active.length > 0 && (
              <section className="mt-8" aria-labelledby="active-heading">
                <h2 id="active-heading" className="text-lg font-semibold">Happening now</h2>
                <div className="mt-3 space-y-3">
                  {data.active.map((i) => (
                    <IncidentCard key={i.id} incident={i} names={COMPONENT_NAMES} />
                  ))}
                </div>
              </section>
            )}

            <section className="mt-10" aria-labelledby="components-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="components-heading" className="text-lg font-semibold">Uptime, last 90 days</h2>
                <Legend />
              </div>
              <Card className="mt-3 divide-y p-0">
                {data.components.map((c) => (
                  <div key={c.id} className="p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="font-medium">{c.name}</h3>
                      <HealthLabel health={c.status} />
                    </div>
                    <UptimeBars component={c} />
                  </div>
                ))}
              </Card>
              <p className="mt-2 text-xs text-muted-foreground">
                Checked automatically every minute, plus incidents our team reports. Days are in UTC. Minutes when nothing could check count as downtime.
              </p>
            </section>

            <section className="mt-10" aria-labelledby="past-heading">
              <h2 id="past-heading" className="text-lg font-semibold">Past incidents</h2>
              {data.past.length ? (
                <div className="mt-3 space-y-3">
                  {data.past.map((i) => (
                    <IncidentCard key={i.id} incident={i} names={COMPONENT_NAMES} />
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No incidents in the last 90 days.</p>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
