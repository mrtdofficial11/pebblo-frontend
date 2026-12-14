import { useRef, useState, type ChangeEvent } from "react";
import { Copy, ImageUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Tooltip } from "@/components/ui/menus";
import { assetService, uploadPathFor, type ProjectAsset } from "@/services";
import { useStrings } from "@/i18n";

const ACCEPT = ".png,.jpg,.jpeg,.gif,.webp,.avif,.svg,.ico,.woff,.woff2,.ttf,.otf,.pdf,.mp4,.webm,.mp3";

export const assetsKey = (projectId: string) => ["project-assets", projectId] as const;

/** The project's uploaded files. Shared by the Code tab and the preview. */
export function useProjectAssets(projectId: string | undefined) {
  return useQuery({ queryKey: assetsKey(projectId ?? ""), queryFn: () => assetService.list(projectId!), enabled: !!projectId, staleTime: 30_000 });
}

const size = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Upload images, fonts and PDFs into public/. They show in the preview and are published with the site. */
export function UploadsPanel({ projectId, canEdit }: { projectId: string; canEdit: boolean }) {
  const tr = useStrings().builderTabs.code.uploads;
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const { data: assets = [] } = useProjectAssets(projectId);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setBusy(files.length);
    for (const file of files) {
      try {
        await assetService.upload(projectId, uploadPathFor(file), file);
      } catch (err) {
        toast.error(tr.failed(file.name), { description: err instanceof Error ? err.message : undefined });
      } finally {
        setBusy((n) => n - 1);
      }
    }
    qc.invalidateQueries({ queryKey: assetsKey(projectId) });
  };

  const remove = async (a: ProjectAsset) => {
    try {
      await assetService.remove(projectId, a.path);
      qc.invalidateQueries({ queryKey: assetsKey(projectId) });
      toast.success(tr.removed(a.sitePath));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr.failed(a.sitePath));
    }
  };

  const copy = (a: ProjectAsset) => navigator.clipboard?.writeText(a.sitePath).then(() => toast.success(tr.copied(a.sitePath)));

  return (
    <section aria-labelledby="uploads-heading" className="border-t">
      <div className="flex items-center justify-between px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <h3 id="uploads-heading">{tr.title}</h3>
        {canEdit && (
          <Tooltip content={tr.upload}>
            <button type="button" className="flex size-7 items-center justify-center rounded-[6px] hover:bg-muted" aria-label={tr.upload} onClick={() => input.current?.click()} disabled={busy > 0}>
              {busy > 0 ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <ImageUp className="size-3.5" aria-hidden />}
            </button>
          </Tooltip>
        )}
        <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={onFiles} />
      </div>
      {assets.length === 0 ? (
        <p className="px-3 pb-3 pt-1 text-xs text-muted-foreground">{tr.empty}</p>
      ) : (
        <ul className="max-h-56 overflow-y-auto px-1.5 pb-2 pt-1">
          {assets.map((a) => (
            <li key={a.path} className="group flex items-center gap-2 rounded-[6px] px-1.5 py-1 text-xs hover:bg-muted">
              {a.contentType.startsWith("image/") ? <img src={a.url} alt="" className="size-6 shrink-0 rounded object-cover" /> : <span className="size-6 shrink-0 rounded bg-muted" aria-hidden />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono" title={a.sitePath}>{a.sitePath}</span>
                <span className="text-muted-foreground">
                  {a.width && a.height ? `${a.width}×${a.height} · ` : ""}
                  {size(a.bytes)}
                </span>
              </span>
              <button type="button" className="flex size-6 items-center justify-center rounded hover:bg-background" aria-label={tr.copy(a.sitePath)} onClick={() => copy(a)}>
                <Copy className="size-3" aria-hidden />
              </button>
              {canEdit && (
                <button type="button" className="flex size-6 items-center justify-center rounded hover:bg-background" aria-label={tr.remove(a.sitePath)} onClick={() => remove(a)}>
                  <Trash2 className="size-3" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && <p className="px-3 pb-3 text-[11px] leading-4 text-muted-foreground">{tr.hint}</p>}
    </section>
  );
}
