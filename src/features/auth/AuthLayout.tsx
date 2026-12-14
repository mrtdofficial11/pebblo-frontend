import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/toggles";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";

function BrandPanel() {
  const { benefits, tagline, madeIn } = useStrings().auth.brand;
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % benefits.length), 3500);
    return () => clearInterval(id);
  }, [benefits.length]);

  return (
    <aside className="bg-brand-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
      <div className="bg-grid absolute inset-0 opacity-20" aria-hidden />
      <p className="relative text-sm font-semibold uppercase tracking-wide text-white/80">Pebblo</p>
      <div className="relative">
        <p className="text-4xl font-bold leading-tight">{tagline}</p>
        <p className="mt-6 flex min-h-8 items-center gap-2 text-lg" aria-live="polite">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          <span key={i} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">
            {benefits[i]}
          </span>
        </p>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {benefits.map((b, n) => (
            <span key={b} className={cn("h-1.5 rounded-pill bg-white/40 transition-all", n === i ? "w-8 bg-white" : "w-3")} />
          ))}
        </div>
      </div>
      <p className="relative text-sm text-white/80">{madeIn}</p>
    </aside>
  );
}

/** Split layout for sign-in screens. Signed-in users skip straight to the app. */
export function AuthLayout() {
  // Only redirect users who arrive already signed in. Signing in on these pages
  // navigates on its own (to verify email, onboarding or the app).
  const [signedInOnArrival] = useState(() => useSession.getState().hasSession);
  const { pathname } = useLocation();
  if (signedInOnArrival && !pathname.endsWith("/verify-email")) return <Navigate to="/app" replace />;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between px-6">
          <Logo />
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-sm">
            <Outlet />
          </div>
        </main>
      </div>
      <BrandPanel />
    </div>
  );
}
