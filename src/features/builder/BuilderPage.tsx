import { isEnabled } from "@/config/flags";
import { useEffect, useState } from "react";
import { useBlocker, useLocation, useNavigate, useParams } from "react-router-dom";
import { USE_MOCKS } from "@/lib/api-client";
import { useSession } from "@/hooks/use-session";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Code2, Eye, MessageSquare, MoreHorizontal } from "lucide-react";
import { Group, Panel, Separator, useDefaultLayout, usePanelRef } from "react-resizable-panels";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlays";
import { TooltipProvider } from "@/components/ui/menus";
import { ErrorState } from "@/components/app/states";
import { AppNotFoundPage } from "@/pages/app/AppNotFoundPage";
import { builderService, projectService } from "@/services";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useBuilder, useHasUnsaved } from "./store";
import { BuilderTopBar, AddressBar, type BuilderDialog } from "./TopBar";
import { ChatPanel } from "./chat/ChatPanel";
import { WorkspacePanel, workspaceTabs } from "./Workspace";
import { VersionHistory } from "./dialogs/VersionHistory";
import { PublishDialog } from "./dialogs/PublishDialog";
import { GitHubDialog } from "./dialogs/GitHubDialog";
import { InstructionsDialog } from "./dialogs/InstructionsDialog";
import { usePresenceChannel } from "./presence";
import { useStrings } from "@/i18n";

/** Desktop: resizable chat | workspace with collapse buttons and remembered sizes. */
function DesktopLayout() {
  const tr = useStrings().builder;
  const chatRef = usePanelRef();
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const layout = useDefaultLayout({ id: "builder-layout", storage: localStorage });
  // A saved layout can reopen with chat hidden; read the real state once mounted.
  useEffect(() => setChatCollapsed(!!chatRef.current?.isCollapsed()), [chatRef]);

  return (
    <Group orientation="horizontal" defaultLayout={layout.defaultLayout} onLayoutChanged={layout.onLayoutChanged} className="min-h-0 flex-1">
      <Panel id="chat" panelRef={chatRef} defaultSize="32" minSize="22" maxSize="55" collapsible collapsedSize="0" onResize={() => setChatCollapsed(!!chatRef.current?.isCollapsed())}>
        <ChatPanel />
      </Panel>
      <Separator className="group relative w-px bg-border outline-none transition-colors hover:bg-primary data-[separator=active]:bg-primary focus-visible:bg-primary">
        {chatCollapsed ? (
          // Hidden chat sits at the window edge, so show a full tab instead of a half-hidden handle.
          <button
            type="button"
            onClick={() => chatRef.current?.expand()}
            className="absolute left-0 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-r-input border border-l-0 bg-background px-1.5 py-3 text-xs font-medium text-muted-foreground shadow-soft hover:text-foreground"
            aria-label={tr.showChat}
          >
            <MessageSquare className="size-4" aria-hidden />
            <span className="[writing-mode:vertical-rl]">{tr.chat}</span>
            <ChevronRight className="size-3" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => chatRef.current?.collapse()}
            className="absolute left-1/2 top-1/2 z-10 flex h-8 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[4px] border bg-background text-muted-foreground shadow-sm hover:text-foreground"
            aria-label={tr.hideChat}
          >
            <ChevronLeft className="size-3" aria-hidden />
          </button>
        )}
      </Separator>
      <Panel id="workspace" defaultSize="68" minSize="35">
        <WorkspacePanel />
      </Panel>
    </Group>
  );
}

type MobilePane = "chat" | "preview" | "code" | "more";

/** Phones: one pane at a time with a bottom segmented control. */
function MobileLayout() {
  const tr = useStrings().builder;
  const { tab, set } = useBuilder();
  const [pane, setPane] = useState<MobilePane>("chat");
  const panes: { id: MobilePane; label: string; icon: typeof Eye }[] = [
    { id: "chat", label: tr.panes.chat, icon: MessageSquare },
    { id: "preview", label: tr.panes.preview, icon: Eye },
    { id: "code", label: tr.panes.code, icon: Code2 },
    { id: "more", label: tr.panes.more, icon: MoreHorizontal },
  ];
  useEffect(() => {
    if (tab === "preview" || tab === "code") setPane((p) => (p === "chat" ? p : tab));
  }, [tab]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1">
        {pane === "chat" ? (
          <ChatPanel />
        ) : pane === "more" ? (
          <div className="flex h-full flex-col">
            <div className="flex gap-1 border-b p-2" role="tablist" aria-label={tr.moreTools}>
              {workspaceTabs.slice(2).map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => set({ tab: t.id })} className={cn("flex-1 rounded-input py-2 text-xs font-medium", tab === t.id ? "bg-primary/10 text-primary" : "text-muted-foreground")}>
                  {tr.tabs[t.id]}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1">{workspaceTabs.slice(2).some((t) => t.id === tab) && <WorkspacePanel hideTabs />}</div>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            {pane === "preview" && <div className="flex justify-center border-b p-2"><AddressBar /></div>}
            <div className="min-h-0 flex-1"><WorkspacePanel hideTabs /></div>
          </div>
        )}
      </div>
      <nav aria-label={tr.views} className="grid grid-cols-4 border-t bg-background pb-[env(safe-area-inset-bottom)]">
        {panes.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={pane === id}
            onClick={() => {
              setPane(id);
              if (id === "preview" || id === "code") set({ tab: id });
              if (id === "more" && !workspaceTabs.slice(2).some((t) => t.id === tab)) set({ tab: "check" });
            }}
            className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", pane === id ? "text-primary" : "text-muted-foreground")}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function UnsavedGuard() {
  const tr = useStrings().builder;
  const unsaved = useHasUnsaved();
  const blocker = useBlocker(({ currentLocation, nextLocation }) => unsaved && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [unsaved]);

  return (
    <Dialog open={blocker.state === "blocked"} onOpenChange={(o) => !o && blocker.reset?.()}>
      <DialogContent>
        <DialogTitle>{tr.leaveTitle}</DialogTitle>
        <DialogDescription className="mt-2">{tr.leaveBody}</DialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => blocker.reset?.()}>{tr.stay}</Button>
          <Button className="bg-severity-critical hover:bg-severity-critical/90" onClick={() => blocker.proceed?.()}>{tr.leave}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function BuilderPage() {
  const tr = useStrings().builder;
  const { id = "" } = useParams();
  const project = useQuery({ queryKey: ["builder-project", id], queryFn: () => projectService.get(id) });
  const state = useQuery({
    queryKey: ["builder-state", id],
    queryFn: () => builderService.getState(id, project.data!.name),
    enabled: !!project.data,
    staleTime: Infinity,
    gcTime: 0,
  });
  const { init, reset, s, set, triggerError } = useBuilder();
  const loadedId = useBuilder((st) => st.project?.id);
  const desktop = useMediaQuery("(min-width: 768px)");
  const [dialog, setDialog] = useState<BuilderDialog>(null);

  useEffect(() => {
    if (project.data && state.data && loadedId !== id) init(project.data, state.data);
  }, [project.data, state.data, loadedId, id, init]);
  useEffect(() => () => reset(), [reset]);

  // With the real API, the prompt typed on the New app page becomes the first AI request.
  const location = useLocation();
  const navigate = useNavigate();
  const currency = useSession((st) => st.user?.currency ?? "INR");
  const first = location.state as { firstPrompt?: string; planFirst?: boolean } | null;
  useEffect(() => {
    if (USE_MOCKS || !first?.firstPrompt || !s || loadedId !== id) return;
    navigate(location.pathname, { replace: true, state: null });
    if (s.messages.some((m) => m.role === "user")) return;
    void useBuilder.getState().send(first.firstPrompt, first.planFirst ? "plan" : "build", currency);
  }, [first, s, loadedId, id, navigate, location.pathname, currency]);
  usePresenceChannel();

  // Cmd/Ctrl + 1..5 switch workspace tabs; the dev switch can crash the preview.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) {
        e.preventDefault();
        set({ tab: workspaceTabs[n - 1].id });
      }
    };
    const onError = () => triggerError();
    window.addEventListener("keydown", onKey);
    window.addEventListener("sr-preview-error", onError);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("sr-preview-error", onError);
    };
  }, [set, triggerError]);

  if (project.isPending || (project.data && (state.isPending || !s))) {
    if (state.isError || project.isError) return <div className="flex min-h-screen items-center justify-center p-6"><ErrorState onRetry={() => (project.refetch(), state.refetch())} /></div>;
    return (
      <div className="flex h-screen flex-col" aria-busy="true" aria-label={tr.loading}>
        <Skeleton className="h-14 rounded-none" />
        <div className="grid flex-1 grid-cols-1 gap-px md:grid-cols-[32%_1fr]">
          <Skeleton className="hidden rounded-none md:block" />
          <Skeleton className="rounded-none opacity-60" />
        </div>
      </div>
    );
  }
  if (project.isError) return <div className="flex min-h-screen items-center justify-center p-6"><ErrorState onRetry={() => project.refetch()} /></div>;
  if (!project.data) return <AppNotFoundPage what="project" />;

  const close = (o: boolean) => !o && setDialog(null);

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-[100dvh] flex-col overflow-hidden">
        <Seo title={tr.seoTitle(project.data.name)} description={tr.seoDesc} noindex />
        <BuilderTopBar onOpen={setDialog} />
        {desktop ? <DesktopLayout /> : <MobileLayout />}
        <VersionHistory open={dialog === "history"} onOpenChange={close} />
        <PublishDialog open={dialog === "publish"} onOpenChange={close} />
        {isEnabled("builderGithub") && <GitHubDialog open={dialog === "github"} onOpenChange={close} />}
        <InstructionsDialog />
        <UnsavedGuard />
      </div>
    </TooltipProvider>
  );
}
