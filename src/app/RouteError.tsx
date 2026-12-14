import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { reportError } from "@/lib/report-error";
import { Button } from "@/components/ui/button";

/** Friendly fallback when a route throws (including a failed chunk load). */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  useEffect(() => {
    // Not-found pages are expected; only real failures are reported.
    if (!isRouteErrorResponse(error) || error.status >= 500) reportError(error, { where: "route" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-muted-foreground">
          This page hit an error. Reloading usually fixes it. If it keeps happening, let us know.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => window.location.reload()}>Reload page</Button>
          <Button variant="secondary" asChild>
            <Link to="/contact">Report problem</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
