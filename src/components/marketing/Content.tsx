import { Link } from "react-router-dom";
import { Check, Clock, Minus, X } from "lucide-react";
import { Accordion, AccordionItem } from "@/components/ui/overlays";
import { Card } from "@/components/ui/primitives";
import { checks } from "@/content/checks";
import { testimonials } from "@/config/testimonials";
import { formatDate } from "@/lib/date";
import type { BlogPost, FaqItem } from "@/types";

export function FAQAccordion({ items }: { items: FaqItem[] }) {
  return (
    <Accordion type="single" collapsible className="mx-auto max-w-3xl">
      {items.map((item, i) => (
        <AccordionItem key={item.q} value={`q${i}`} title={item.q}>
          {item.a}
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function CheckGrid({ withWhy = false }: { withWhy?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {checks.map(({ id, icon: Icon, title, why }) => (
        <li key={id}>
          <Card className="flex h-full gap-4 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-input bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <h3 className="font-semibold">{title}</h3>
              {withWhy && <p className="mt-1 text-sm text-muted-foreground">{why}</p>}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

type Mark = "yes" | "partial" | "no";
const rows: { label: string; typical: Mark; us: Mark }[] = [
  { label: "Security checks built in", typical: "partial", us: "yes" },
  { label: "Import and fix apps from other tools", typical: "no", us: "yes" },
  { label: "Clear usage limits shown before you spend", typical: "partial", us: "yes" },
  { label: "INR pricing with UPI", typical: "no", us: "yes" },
  { label: "Code export and GitHub sync", typical: "partial", us: "yes" },
];

function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === "yes")
    return (
      <span className="inline-flex items-center gap-1.5 text-severity-pass">
        <Check className="size-4" aria-hidden /> <span className="text-sm">Yes</span>
      </span>
    );
  if (mark === "partial")
    return (
      <span className="inline-flex items-center gap-1.5 text-severity-medium">
        <Minus className="size-4" aria-hidden /> <span className="text-sm">Partly</span>
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <X className="size-4" aria-hidden /> <span className="text-sm">No</span>
    </span>
  );
}

export function ComparisonTable() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="relative overflow-x-auto rounded-card border">
        <table className="w-full text-sm">
          <caption className="sr-only">Pebblo compared with typical AI app builders</caption>
          <thead>
            <tr className="border-b bg-surface">
              <th scope="col" className="p-4 text-left font-semibold">
                What you get
              </th>
              <th scope="col" className="p-4 text-left font-semibold">
                Typical AI app builders
              </th>
              <th scope="col" className="p-4 text-left font-semibold text-primary">
                Pebblo
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b last:border-0">
                <th scope="row" className="p-4 text-left font-normal">
                  {r.label}
                </th>
                <td className="p-4">
                  <MarkIcon mark={r.typical} />
                </td>
                <td className="p-4">
                  <MarkIcon mark={r.us} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Based on our goals and current plans. Features may change.
      </p>
    </div>
  );
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Card className="group relative flex h-full flex-col overflow-hidden">
      <div className="bg-brand-gradient aspect-[16/9] opacity-90" aria-hidden />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-muted-foreground">
          {formatDate(post.date)} · <Clock className="inline size-3" aria-hidden /> {post.readingMinutes} min read
        </p>
        <h3 className="mt-2 text-lg font-semibold">
          <Link to={`/blog/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">{post.description}</p>
      </div>
    </Card>
  );
}

export function TableOfContents({ sections }: { sections: BlogPost["sections"] }) {
  return (
    <nav aria-label="On this page" className="rounded-card border p-4 text-sm">
      <p className="mb-2 font-semibold">On this page</p>
      <ol className="space-y-1.5">
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className="text-muted-foreground hover:text-foreground">
              {s.heading}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Renders only when real testimonials exist in config. */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {testimonials.map((tm) => (
        <li key={tm.name}>
          <Card className="h-full p-6">
            <blockquote className="text-sm">“{tm.quote}”</blockquote>
            <p className="mt-4 text-sm font-semibold">{tm.name}</p>
            <p className="text-xs text-muted-foreground">{tm.role}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
