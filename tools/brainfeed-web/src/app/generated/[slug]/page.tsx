import { getGeneratedArticle, getGeneratedArticles } from "@/lib/vault";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function GeneratedArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getGeneratedArticle(slug);
  if (!article) notFound();

  const fm = article.frontmatter;

  return (
    <article className="mx-auto max-w-[720px] px-6 py-10">
      <div className="mb-8">
        <Link
          href="/generated"
          className="text-sm text-text-muted hover:text-accent transition-colors"
        >
          &larr; Back to generated
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-text-muted">
        <span className="rounded px-1.5 py-0.5 bg-accent/15 text-accent font-bold uppercase tracking-wider text-[10px]">
          {fm["source-kind"]}
        </span>
        <span>Generated {fm.created}</span>
        {fm["reading-time"] > 0 && <span>{fm["reading-time"]} min read</span>}
      </div>

      <MarkdownRenderer content={article.content} />

      <div className="mt-12 pt-6 border-t border-border flex items-center gap-3">
        <a
          href={fm["source-url"]}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
        >
          Original source
        </a>
        <Link
          href={
            fm["source-kind"] === "video"
              ? `/videos/${fm["source-slug"]}`
              : `/articles/${fm["source-slug"]}`
          }
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
        >
          Source article
        </Link>
      </div>
    </article>
  );
}
