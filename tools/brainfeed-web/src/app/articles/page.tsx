import { Suspense } from "react";
import { getArticles } from "@/lib/vault";
import { ArticleCard } from "@/components/ArticleCard";
import { ArticleFilters } from "@/components/ArticleFilters";
import type { Article } from "@/lib/types";

function sortArticles(
  articles: Article[],
  sort: string
): Article[] {
  switch (sort) {
    case "date":
      return [...articles].sort(
        (a, b) =>
          (b.frontmatter.published ?? "").localeCompare(
            a.frontmatter.published ?? ""
          )
      );
    case "source":
      return [...articles].sort((a, b) =>
        (a.frontmatter.source ?? "").localeCompare(b.frontmatter.source ?? "")
      );
    default:
      return articles; // already sorted by score from vault.ts
  }
}

function filterArticles(
  articles: Article[],
  source: string,
  tag: string,
  minScore: number
): Article[] {
  return articles.filter((a) => {
    const fm = a.frontmatter;
    if (source && fm.source !== source) return false;
    if (tag && !(fm.tags ?? []).includes(tag)) return false;
    if (minScore && (fm.score ?? 0) < minScore) return false;
    return true;
  });
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; source?: string; tag?: string; min?: string }>;
}) {
  const params = await searchParams;
  const articles = await getArticles();

  const sources = [...new Set(articles.map((a) => a.frontmatter.source).filter(Boolean))];
  const tags = [
    ...new Set(articles.flatMap((a) => a.frontmatter.tags ?? []).filter((t) => t !== "brainfeed" && t !== "article")),
  ];

  const filtered = filterArticles(
    articles,
    params.source || "",
    params.tag || "",
    params.min ? parseInt(params.min) : 0
  );
  const sorted = sortArticles(filtered, params.sort || "score");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Articles</h1>
          <p className="text-sm text-text-muted mt-1">
            {sorted.length} article{sorted.length !== 1 ? "s" : ""}
            {articles.length !== sorted.length && ` (${articles.length} total)`}
          </p>
        </div>
      </div>

      <Suspense fallback={null}>
        <ArticleFilters sources={sources} tags={tags} />
      </Suspense>

      <div className="mt-6 space-y-3">
        {sorted.length === 0 ? (
          <div className="rounded-xl border border-border bg-bg-card p-12 text-center">
            <p className="text-text-muted">No articles yet.</p>
            <p className="text-sm text-text-dim mt-2">
              Run <code className="text-accent">/brainfeed-score</code> to
              process inbox items into rich notes.
            </p>
          </div>
        ) : (
          sorted.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))
        )}
      </div>
    </div>
  );
}
