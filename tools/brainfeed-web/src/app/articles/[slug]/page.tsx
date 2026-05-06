import { notFound } from "next/navigation";
import Link from "next/link";
import { getArticle } from "@/lib/vault";
import { ScoreBadge } from "@/components/ScoreBar";
import { InterestPills } from "@/components/InterestPills";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) notFound();

  const fm = article.frontmatter;
  const obsidianUri = `obsidian://open?vault=SecondBrain&file=brainfeed/articles/${slug}`;

  return (
    <article className="mx-auto max-w-[720px] px-6 py-10">
      <div className="mb-8">
        <Link
          href="/articles"
          className="text-sm text-text-muted hover:text-accent transition-colors"
        >
          &larr; Back to articles
        </Link>
      </div>

      <div className="flex items-center gap-3 mb-4 text-sm text-text-muted">
        <ScoreBadge score={fm.score ?? 0} />
        <span>{fm.source}</span>
        <span className="text-text-dim">·</span>
        <span>{fm.published}</span>
      </div>

      <InterestPills interests={fm["matched-interests"] ?? []} />

      <div className="mt-8">
        <MarkdownRenderer content={article.content} />
      </div>

      <div className="mt-12 pt-6 border-t border-border flex items-center gap-3">
        {fm["source-url"] && (
          <a
            href={fm["source-url"]}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
          >
            Read original
          </a>
        )}
        <a
          href={obsidianUri}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
        >
          Open in Obsidian
        </a>
      </div>
    </article>
  );
}
