import { Link, useParams } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Seo } from "@/components/Seo";
import { legalDocs } from "@/content/legal";
import { legalIsDraft } from "@/config/site";
import { formatDate } from "@/lib/date";
import { t } from "@/i18n";
import NotFoundPage from "./NotFoundPage";

export default function LegalPage() {
  const { doc } = useParams();
  const page = legalDocs.find((d) => d.slug === doc);
  if (!page) return <NotFoundPage />;

  return (
    <>
      <Seo title={`${page.title} | Pebblo`} description={page.description} />
      <div className="container max-w-3xl py-14">
        {legalIsDraft && (
        <p role="note" className="mb-8 flex items-center gap-2 rounded-input border border-severity-medium/40 bg-severity-medium/10 p-3 text-sm font-medium">
          <AlertTriangle className="size-4 shrink-0 text-severity-medium" aria-hidden />
          {t.legal.draft}
        </p>
        )}
        <h1 className="text-4xl font-bold tracking-tight">{page.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {formatDate(page.updated)}</p>
        <nav aria-label="Legal pages" className="mt-6 flex flex-wrap gap-2 text-sm">
          {legalDocs.map((d) => (
            <Link
              key={d.slug}
              to={`/legal/${d.slug}`}
              aria-current={d.slug === page.slug ? "page" : undefined}
              className="rounded-pill border px-3 py-1 hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:text-primary"
            >
              {d.title}
            </Link>
          ))}
        </nav>
        <div className="mt-10 space-y-8">
          {page.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-xl font-semibold">{s.heading}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
