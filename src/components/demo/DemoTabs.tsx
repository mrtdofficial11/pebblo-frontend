import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Badge, Card } from "@/components/ui/primitives";
import { BuildDemo, CheckDemo, ImportDemo } from "./demos";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";
import { Code2, Globe, Pause, Play } from "lucide-react";
import { usePreferences } from "@/hooks/use-preferences";

const TABS = ["build", "import", "check"] as const;
type Tab = (typeof TABS)[number];
const TAB_MS = 7000;

/** Hero demo: loops through the three tabs, pauses on hover or focus. */
export function DemoTabs() {
  const [tab, setTab] = useState<Tab>("build");
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualPause, setManualPause] = useState(false);
  const reducedMotion = usePreferences((s) => s.reducedMotion);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (paused || reduced || reducedMotion || manualPause) return;
    const id = setTimeout(() => {
      setTab((cur) => TABS[(TABS.indexOf(cur) + 1) % TABS.length]);
      setCycle((c) => c + 1);
    }, TAB_MS);
    return () => clearTimeout(id);
  }, [tab, paused, reduced, reducedMotion, manualPause, cycle]);

  const running = !paused && !manualPause && !reduced && !reducedMotion;

  return (
    <Card
      className="product-demo overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
      aria-label="Product demo"
      role="region"
    >
      <div className="flex items-center justify-between border-b bg-surface/80 px-5 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold"><Code2 className="size-4 text-primary" aria-hidden /> Your next big idea</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Globe className="size-3.5" aria-hidden /> Web app</span>
      </div>
      <Tabs className="p-4 sm:p-5"
        value={tab}
        onValueChange={(v) => {
          setTab(v as Tab);
          setCycle((c) => c + 1);
          trackEvent("demo_tab", { tab: v });
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <TabsList aria-label="Demo">
            <TabsTrigger value="build">{t.demo.build}</TabsTrigger>
            <TabsTrigger value="import">{t.demo.import}</TabsTrigger>
            <TabsTrigger value="check">{t.demo.check}</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2"><Badge tone="neutral">{t.demo.label}</Badge><button type="button" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" aria-label={manualPause ? "Play demo" : "Pause demo"} aria-pressed={manualPause} onClick={() => setManualPause((v) => !v)}>{manualPause ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}</button></div>
        </div>
        <TabsContent value="build">
          <BuildDemo running={running} cycle={cycle} />
        </TabsContent>
        <TabsContent value="import">
          <ImportDemo running={running} cycle={cycle} />
        </TabsContent>
        <TabsContent value="check">
          <CheckDemo running={running} cycle={cycle} />
        </TabsContent>
      </Tabs>
      <div className="flex items-center justify-between border-t bg-surface/60 px-5 py-3 text-xs text-muted-foreground"><span>Prompt. Preview. Possibility.</span><span className="font-medium text-primary">Built with Pebblo</span></div>
    </Card>
  );
}
