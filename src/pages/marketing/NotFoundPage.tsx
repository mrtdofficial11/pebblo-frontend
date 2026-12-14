import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";
import { posts } from "@/content/blog";
import { t } from "@/i18n";

const pages = [
  { to: "/", label: "Home" },
  { to: "/features", label: "Features" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/launch-check", label: "Launch Check" },
  { to: "/free-check", label: "Free app check" },
  { to: "/import-and-fix", label: "Import and fix" },
  { to: "/pricing", label: "Pricing" },
  { to: "/blog", label: "Blog" },
  { to: "/faq", label: "FAQ" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  ...posts.map((p) => ({ to: `/blog/${p.slug}`, label: p.title })),
];

export default function NotFoundPage() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const results = submitted ? pages.filter((p) => p.label.toLowerCase().includes(submitted.toLowerCase())) : [];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(query.trim());
  };

  return (
    <>
      <Seo title="Page not found | Pebblo" description="This page does not exist. Search the site or go back home." noindex />
      <div className="container max-w-xl py-24 text-center">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">{t.notFound.title}</h1>
        <p className="mt-4 text-muted-foreground">{t.notFound.body}</p>
        <form onSubmit={onSubmit} role="search" className="mt-8 flex gap-2">
          <label htmlFor="nf-search" className="sr-only">
            {t.notFound.search}
          </label>
          <Input id="nf-search" type="search" placeholder={t.notFound.search} value={query} onChange={(e) => setQuery(e.target.value)} />
          <Button type="submit" size="icon" aria-label={t.notFound.search}>
            <Search aria-hidden />
          </Button>
        </form>
        {submitted && (
          <div className="mt-4 text-left" aria-live="polite">
            {results.length ? (
              <ul className="space-y-1">
                {results.map((r) => (
                  <li key={r.to}>
                    <Link to={r.to} className="text-primary hover:underline">
                      {r.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No pages match “{submitted}”.</p>
            )}
          </div>
        )}
        <ul className="mt-10 flex flex-wrap justify-center gap-2 text-sm">
          {pages.slice(1, 7).map((p) => (
            <li key={p.to}>
              <Link to={p.to} className="inline-block rounded-pill border px-3 py-1.5 hover:bg-muted">
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
        <Button className="mt-8" asChild>
          <Link to="/">{t.notFound.home}</Link>
        </Button>
      </div>
    </>
  );
}
