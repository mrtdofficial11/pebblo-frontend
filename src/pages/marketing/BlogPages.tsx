import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Badge, Card } from "@/components/ui/primitives";
import { PageHero, Section } from "@/components/marketing/basics";
import { BlogCard, TableOfContents } from "@/components/marketing/Content";
import { getPost, posts } from "@/content/blog";
import { site } from "@/config/site";
import { formatDate } from "@/lib/date";
import NotFoundPage from "./NotFoundPage";

export function BlogIndexPage() {
  return (
    <>
      <Seo
        title="Blog | Pebblo"
        description="Practical guides on launching AI-built apps: database security, payments, production errors and app store submissions."
      />
      <PageHero eyebrow="Blog" title="Guides for getting apps live" intro="Plain-English notes from fixing real AI-built apps." />
      <Section>
        <ul className="grid gap-6 md:grid-cols-3">
          {posts.map((p) => (
            <li key={p.slug}>
              <BlogCard post={p} />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export function BlogPostPage() {
  const { slug = "" } = useParams();
  const post = getPost(slug);
  if (!post) return <NotFoundPage />;

  const related = posts.filter((p) => p.slug !== post.slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: site.name },
  };

  return (
    <>
      <Seo title={`${post.title} | Pebblo`} description={post.description} jsonLd={jsonLd} />
      <article>
        <header className="border-b bg-surface">
          <div className="container max-w-3xl py-14">
            <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> All posts
            </Link>
            <div className="mt-6 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Badge key={tag} tone="primary">
                  {tag}
                </Badge>
              ))}
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight">{post.title}</h1>
            <p className="mt-4 text-lg text-muted-foreground">{post.description}</p>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <time dateTime={post.date}>{formatDate(post.date)}</time> · <Clock className="size-4" aria-hidden />
              {post.readingMinutes} min read
            </p>
          </div>
        </header>
        <div className="container grid max-w-5xl gap-10 py-12 lg:grid-cols-[1fr_240px]">
          <div className="min-w-0 space-y-10 lg:order-1">
            {post.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-2xl font-bold">{s.heading}</h2>
                {s.paragraphs.map((para) => (
                  <p key={para.slice(0, 32)} className="mt-4 leading-relaxed text-foreground/90">
                    {para}
                  </p>
                ))}
              </section>
            ))}
            <Card className="flex items-center gap-4 p-5">
              <div className="bg-brand-gradient size-12 shrink-0 rounded-full" aria-hidden />
              <div>
                <p className="font-semibold">{post.author.name}</p>
                <p className="text-sm text-muted-foreground">{post.author.role}</p>
              </div>
            </Card>
          </div>
          <aside className="lg:order-2">
            <div className="lg:sticky lg:top-24">
              <TableOfContents sections={post.sections} />
            </div>
          </aside>
        </div>
      </article>
      <Section muted>
        <h2 className="mb-6 text-2xl font-bold">Related posts</h2>
        <ul className="grid gap-6 md:grid-cols-2">
          {related.map((p) => (
            <li key={p.slug}>
              <BlogCard post={p} />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
