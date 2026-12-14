import { useEffect, useMemo, useRef, useState } from "react";
import { templateDocument } from "@/content/template-documents";
import { cn } from "@/lib/utils";
import { useStrings } from "@/i18n";

/** Scaled rendering of the actual starter, rather than a placeholder image. */
export function TemplateArtwork({ templateId, className }: { templateId: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const html = useMemo(() => templateDocument(templateId).replace(/<script>[\s\S]*?<\/script>/g, "").replace("</style>", "html{overflow:hidden}</style>"), [templateId]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("template-artwork relative w-full overflow-hidden bg-muted", className)} aria-hidden="true">
      <iframe title={useStrings().shell.templateThumb} srcDoc={html} sandbox="" loading="lazy" tabIndex={-1}
        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
        style={{ width: 900, height: 650, transform: `scale(${width / 900})` }} />
    </div>
  );
}
