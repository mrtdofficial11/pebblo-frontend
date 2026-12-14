import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Seo, faqJsonLd } from "@/components/Seo";
import { Input } from "@/components/ui/primitives";
import { PageHero, Section } from "@/components/marketing/basics";
import { FAQAccordion } from "@/components/marketing/Content";
import { allFaq } from "@/content/faq";
import type { FaqItem } from "@/types";

const groups: FaqItem["group"][] = ["Product", "Launch Check", "Billing", "Privacy"];

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? allFaq.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : allFaq;
  }, [query]);

  return (
    <>
      <Seo title="FAQ | Pebblo" description="Answers about importing apps, Launch Check, AI fixes, credits, payments, refunds and how your code is stored." jsonLd={faqJsonLd(allFaq)} />
      <PageHero eyebrow="FAQ" title="Frequently asked questions">
        <div className="relative mx-auto max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="faq-search" className="sr-only">
            Search questions
          </label>
          <Input
            id="faq-search"
            type="search"
            placeholder="Search questions"
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </PageHero>
      <Section>
        <p className="sr-only" aria-live="polite">
          {filtered.length} questions shown
        </p>
        {filtered.length === 0 ? (
          <p className="text-center text-muted-foreground">No questions match “{query}”. Try another word, or contact us.</p>
        ) : (
          <div className="space-y-12">
            {groups.map((g) => {
              const items = filtered.filter((f) => f.group === g);
              if (!items.length) return null;
              return (
                <div key={g}>
                  <h2 className="mx-auto mb-2 max-w-3xl text-xl font-bold">{g}</h2>
                  <FAQAccordion items={items} />
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </>
  );
}
