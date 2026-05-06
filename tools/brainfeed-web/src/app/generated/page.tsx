import { getGeneratedArticles } from "@/lib/vault";
import Link from "next/link";
import { InterestPills } from "@/components/InterestPills";

export const dynamic = "force-dynamic";

export default async function GeneratedPage() {
  const articles = await getGeneratedArticles();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Generated Articles</h1>
        <p className="text-sm text-text-muted mt-1">
          {articles.length} learning article{articles.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {articles.map((article) => {
          const fm = article.frontmatter;
          const titleMatch = article.content.match(/^#\s+(.+)$/m);
          const title = titleMatch ? titleMatch[1] : fm.title || article.slug;

          return (
            <Link
              key={article.slug}
              href={`/generated/${article.slug}`}
              className="block group"
            >
              <div className="rounded-xl border border-accent/20 bg-bg-card p-5 transition-all hover:border-accent/40 hover:bg-bg-hover">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-accent/15 text-accent">
                      {fm["source-kind"]}
                    </span>
                    <h3 className="text-base font-semibold leading-snug text-text group-hover:text-accent transition-colors">
                      {title}
                    </h3>
                  </div>
                  {fm["reading-time"] > 0 && (
                    <span className="shrink-0 text-xs text-text-muted">
                      {fm["reading-time"]} min read
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 mb-3 text-xs text-text-muted">
                  <span>Generated {fm.created}</span>
                  <span className="text-text-dim">·</span>
                  <span>From: {fm["source-slug"]}</span>
                </div>

                <InterestPills interests={fm.topics ?? []} />
              </div>
            </Link>
          );
        })}
      </div>

      {articles.length === 0 && (
        <div className="text-center py-16 text-text-muted">
          <p>No generated articles yet.</p>
          <p className="text-sm mt-1">
            Select items from the{" "}
            <Link href="/feed" className="text-accent hover:text-accent-hover">
              Feed
            </Link>{" "}
            to generate learning articles.
          </p>
        </div>
      )}
    </div>
  );
}
