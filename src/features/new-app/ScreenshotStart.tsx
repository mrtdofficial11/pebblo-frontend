import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Frame, ImagePlus, Link2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";

/** A picture or a Figma design the first version is built from. */
export interface Screenshot {
  kind: "image" | "figma";
  file: File;
  /** Object URL for image previews; empty for Figma. */
  url: string;
  /** Figma share link, when started from a link. */
  link?: string;
}

export const FIGMA_RE = /^(https?:\/\/)?(www\.)?figma\.com\/(design|file|proto)\/[A-Za-z0-9]+(\/([^?#]*))?/i;

/** "figma.com/design/AbC123/Bakery-Home?node-id=1" -> "Bakery-Home.fig" */
export function figmaFileName(link: string) {
  const slug = link.match(FIGMA_RE)?.[5]?.split("/")[0];
  return `${slug ? decodeURIComponent(slug) : "Figma design"}.fig`;
}

const MAX_BYTES = 10 * 1024 * 1024;

/** Shrink an image to a small JPEG data URL (for the chat preview and saving with the project). */
export function toThumbnail(file: File, maxWidth = 640): Promise<string | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    img.src = url;
  });
}

/** Preview of the chosen screenshot, shown inside the prompt box. */
export function ScreenshotPreview({ shot, onRemove }: { shot: Screenshot; onRemove: () => void }) {
  const tr = useStrings().newApp.shot;
  const figma = shot.kind === "figma";
  return (
    <div className="mx-2 mb-2 flex items-center gap-3 rounded-input border bg-surface p-2">
      {shot.kind === "figma" ? (
        <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-[6px] bg-primary/10 text-primary">
          <Frame className="size-7" aria-hidden />
        </span>
      ) : (
        <img src={shot.url} alt={tr.yourScreenshot} className="h-16 w-24 shrink-0 rounded-[6px] bg-white object-cover object-top" />
      )}
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium">{tr.buildingFrom(figma)}</p>
        <p className="truncate text-xs text-muted-foreground">{tr.note(shot.link ?? shot.file.name)}</p>
      </div>
      <button type="button" onClick={onRemove} className="flex size-8 items-center justify-center rounded-full hover:bg-muted" aria-label={tr.remove(figma)}>
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** "Start from a screenshot or Figma" card: a picture of an app the user likes, a .fig file or a Figma link. */
export function ScreenshotStart({ onPick }: { onPick: (shot: Screenshot) => void }) {
  const tr = useStrings().newApp.shot;
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const linkInvalid = link.trim() !== "" && !FIGMA_RE.test(link.trim());

  const pick = (file?: File) => {
    if (!file) return;
    if (/\.fig$/i.test(file.name)) {
      if (file.size > 50 * 1024 * 1024) return toast.error(tr.figTooBig);
      return onPick({ kind: "figma", file, url: "" });
    }
    if (!file.type.startsWith("image/")) return toast.error(tr.wrongType);
    if (file.size > MAX_BYTES) return toast.error(tr.imageTooBig);
    onPick({ kind: "image", file, url: URL.createObjectURL(file) });
  };
  const submitLink = (e: FormEvent) => {
    e.preventDefault();
    const value = link.trim();
    if (!FIGMA_RE.test(value)) return;
    onPick({ kind: "figma", file: new File([], figmaFileName(value)), url: "", link: value.replace(/^(?!https?:\/\/)/, "https://") });
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    pick(e.dataTransfer.files[0]);
  };

  // Paste a screenshot straight from the clipboard (Ctrl + V) anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) pick(new File([file], file.name || "pasted-screenshot.png", { type: file.type }));
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onDragOver={(e) => (e.preventDefault(), setDrag(true))}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={cn("mt-4 rounded-card border-2 border-dashed p-5", drag ? "border-primary bg-primary/5" : "border-border")}
    >
      <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-input bg-primary/10 text-primary">
        <ImagePlus className="size-5" aria-hidden />
      </span>
      <div className="flex-1">
        <p className="font-semibold">{tr.title}</p>
        <p className="text-sm text-muted-foreground">{tr.body}</p>
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,.fig" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => ref.current?.click()} className="min-h-10 rounded-input border bg-background px-4 text-sm font-semibold hover:border-primary/60">
          {tr.choose}
        </button>
        <button type="button" onClick={() => setLinkOpen((o) => !o)} aria-expanded={linkOpen} className="inline-flex min-h-10 items-center gap-1.5 rounded-input border bg-background px-3 text-sm font-semibold hover:border-primary/60">
          <Link2 className="size-4" aria-hidden /> {tr.figmaLink}
        </button>
      </div>
      </div>
      {linkOpen && (
        <form onSubmit={submitLink} className="mt-4 border-t pt-4">
          <label htmlFor="figma-link" className="text-sm font-medium">{tr.pasteLink}</label>
          <div className="mt-1 flex gap-2">
            <input
              id="figma-link"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="figma.com/design/…"
              aria-invalid={linkInvalid}
              aria-describedby="figma-link-help"
              className="h-10 min-w-0 flex-1 rounded-input border bg-background px-3 text-sm"
              autoFocus
            />
            <button type="submit" disabled={!FIGMA_RE.test(link.trim())} className="min-h-10 rounded-input bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {tr.use}
            </button>
          </div>
          <p id="figma-link-help" className={cn("mt-1 text-xs", linkInvalid ? "text-severity-critical" : "text-muted-foreground")}>
            {linkInvalid ? tr.badLink : tr.linkHint}
          </p>
        </form>
      )}
    </div>
  );
}
