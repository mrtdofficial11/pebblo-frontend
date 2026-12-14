import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "sonner";
import { applyTheme, usePreferences } from "@/hooks/use-preferences";

// Dev-only panel; it pulls in the mock services, so production builds never load it.
const DevSwitch = import.meta.env.DEV ? lazy(() => import("@/components/DevSwitch").then((m) => ({ default: m.DevSwitch }))) : () => null;

export function Providers({ children }: { children: ReactNode }) {
  const theme = usePreferences((s) => s.theme);
  const density = usePreferences((s) => s.density);
  const reducedMotion = usePreferences((s) => s.reducedMotion);

  // Appearance settings: compact density scales the root font size; reduced motion stops animations.
  useEffect(() => {
    document.documentElement.classList.toggle("density-compact", density === "compact");
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
  }, [density, reducedMotion]);

  // Follow the OS setting while theme is "system".
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="bottom-right" richColors closeButton theme={theme} />
        <Suspense fallback={null}>
          <DevSwitch />
        </Suspense>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
