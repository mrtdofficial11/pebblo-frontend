import { reportError } from "@/lib/report-error";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { getStrings, useStrings } from "@/i18n";

/** Small illustration plus one line and a primary action. */
export function EmptyState({
  title,
  body,
  children,
  className,
}: {
  title: string;
  body: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-card border border-dashed px-6 py-14 text-center", className)}>
      <svg viewBox="0 0 120 80" className="h-20 w-28 text-primary" aria-hidden>
        <rect x="10" y="14" width="100" height="58" rx="10" className="fill-primary/10" />
        <rect x="22" y="26" width="44" height="6" rx="3" fill="currentColor" opacity=".5" />
        <rect x="22" y="38" width="70" height="6" rx="3" fill="currentColor" opacity=".25" />
        <rect x="22" y="50" width="30" height="10" rx="5" className="fill-accent" opacity=".7" />
        <circle cx="96" cy="16" r="10" className="fill-accent" opacity=".35" />
      </svg>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function ErrorState({ onRetry, message, className }: { onRetry?: () => void; message?: string; className?: string }) {
  const s = useStrings().shell;
  return (
    <div role="alert" className={cn("flex flex-col items-center rounded-card border border-severity-critical/30 bg-severity-critical/5 px-6 py-10 text-center", className)}>
      <AlertTriangle className="size-6 text-severity-critical" aria-hidden />
      <p className="mt-3 font-semibold">{s.loadFailed}</p>
      <p className="mt-1 text-sm text-muted-foreground">{message ?? s.loadFailedBody}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RotateCcw aria-hidden /> {s.tryAgain}
        </Button>
      )}
    </div>
  );
}

export function CardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  const s = useStrings().shell;
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)} aria-busy="true" aria-label={s.loading}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-card border p-0">
          <Skeleton className="h-28 rounded-b-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AppPageSkeleton() {
  const s = useStrings().shell;
  return (
    <div className="space-y-6 p-6" aria-busy="true" aria-label={s.loadingPage}>
      <Skeleton className="h-8 w-64" />
      <CardsSkeleton count={3} className="xl:grid-cols-3" />
      <Skeleton className="h-64" />
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Catches render errors inside the app shell and offers a way out. */
export class AppErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error(error, info);
    reportError(error, { where: "app screen", componentStack: info.componentStack?.slice(0, 500) ?? undefined });
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const s = getStrings().shell;
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <AlertTriangle className="mx-auto size-8 text-severity-critical" aria-hidden />
        <h1 className="mt-4 text-xl font-bold">{s.crashTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{s.crashBody}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => window.location.reload()}>{s.reload}</Button>
          <Button variant="secondary" asChild>
            <Link to="/app/help">{s.reportProblem}</Link>
          </Button>
        </div>
      </div>
    );
  }
}
