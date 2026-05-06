import Link from "next/link";
import type { Article } from "@/lib/types";
import { ScoreBadge } from "./ScoreBar";
import { InterestPills } from "./InterestPills";

export function ArticleCard({ article }: { article: Article }) {
  const { frontmatter, slug, content } = article;
  const fm = frontmatter;

  // Extract key insight from the content (> [!tldr] line)
  const tldrMatch = content.match(/>\s*\[!tldr\].*?\n((?:>.*\n?)*)/);
  const keyInsight = tldrMatch
    ? tldrMatch[1]
        .split("\n")
        .map((l) => l.replace(/^>\s?/, "").trim())
        .filter(Boolean)
        .join(" ")
    : article.excerpt;

  // Extract title from the first heading
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : slug;

  return (
    <Link href={`/articles/${slug}`} className="block group">
      <div className="rounded-xl border border-border bg-bg-card p-5 transition-all hover:border-border-hover hover:bg-bg-hover">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base font-semibold leading-snug text-text group-hover:text-accent transition-colors">
            {title}
          </h3>
          <ScoreBadge score={fm.score ?? 0} />
        </div>

        <div className="flex items-center gap-2 mb-3 text-xs text-text-muted">
          <span>{fm.source}</span>
          <span className="text-text-dim">·</span>
          <span>{fm.published}</span>
          {fm.status === "unread" && (
            <>
              <span className="text-text-dim">·</span>
              <span className="text-cyan font-medium">Unread</span>
            </>
          )}
        </div>

        {keyInsight && (
          <p className="text-sm text-text-muted leading-relaxed mb-3 line-clamp-2">
            {keyInsight}
          </p>
        )}

        <InterestPills interests={fm["matched-interests"] ?? []} />
      </div>
    </Link>
  );
}
