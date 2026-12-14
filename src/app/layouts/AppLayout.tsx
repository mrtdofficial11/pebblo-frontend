import { Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Sidebar } from "@/components/app/Sidebar";
import { TopBar } from "@/components/app/TopBar";
import { MobileTabBar } from "@/components/app/MobileTabBar";
import { CommandPalette } from "@/components/app/CommandPalette";
import { OfflineBanner, VerifyEmailBanner, SessionExpiredModal, ShortcutsDialog, useGlobalShortcuts } from "@/components/app/GlobalOverlays";
import { AppErrorBoundary, AppPageSkeleton, ErrorState } from "@/components/app/states";
import { TooltipProvider } from "@/components/ui/menus";
import { useSession } from "@/hooks/use-session";
import { authService } from "@/services";
import { CheckoutDialog } from "@/features/billing/CheckoutDialog";
import { CreditsBanner } from "@/components/app/CreditsBanner";

/** Redirects to login without a session; restores the user after a reload. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, hasSession, signIn, signOut } = useSession();
  const { pathname } = useLocation();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();

  // Lets code outside React (toasts from background scans) navigate in-app.
  useEffect(() => {
    const onNavigate = (e: Event) => navigate((e as CustomEvent<string>).detail);
    window.addEventListener("sr-navigate", onNavigate);
    return () => window.removeEventListener("sr-navigate", onNavigate);
  }, [navigate]);

  useEffect(() => {
    if (hasSession && !user) {
      setFailed(false);
      // A failed restore is shown with a retry; it does not log the user out.
      authService.getCurrentUser().then(signIn).catch(() => setFailed(true));
    }
  }, [hasSession, user, signIn, attempt]);

  if (!hasSession) return <Navigate to="/app/login" replace state={{ from: pathname }} />;
  if (!user && failed) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <ErrorState message="We could not load your account." onRetry={() => setAttempt((a) => a + 1)} />
          <button type="button" onClick={signOut} className="mt-4 w-full text-center text-sm font-medium text-primary hover:underline">
            Log in again
          </button>
        </div>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <Loader2 className="size-6 animate-spin text-primary" aria-label="Loading your workspace" />
      </div>
    );
  }
  return <>{children}</>;
}

export function AppLayout() {
  useGlobalShortcuts();
  const { pathname } = useLocation();

  return (
    <RequireAuth>
      <TooltipProvider delayDuration={300}>
        <div className="app-shell flex min-h-screen bg-surface">
          <a
            href="#app-main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-input focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <OfflineBanner />
            <VerifyEmailBanner />
            <CreditsBanner />
            <TopBar />
            <main id="app-main" className="flex-1 pb-20 md:pb-0">
              <AppErrorBoundary resetKey={pathname}>
                <Suspense fallback={<AppPageSkeleton />}>
                  <Outlet />
                </Suspense>
              </AppErrorBoundary>
            </main>
          </div>
          <MobileTabBar />
          <CommandPalette />
          <ShortcutsDialog />
          <SessionExpiredModal />
          <CheckoutDialog />
        </div>
      </TooltipProvider>
    </RequireAuth>
  );
}
