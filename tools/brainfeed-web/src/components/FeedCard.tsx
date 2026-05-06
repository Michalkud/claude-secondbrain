import Link from "next/link";
import type { FeedItem } from "@/lib/types";
import { ScoreBadge } from "./ScoreBar";
import { InterestPills } from "./InterestPills";

function extractTitle(item: FeedItem): string {
  const match = item.content.match(/^#\s+(.+)$/m);
  return match ? match[1] : item.slug;
}

function extractInsight(item: FeedItem): string {
  const tldr = item.content.match(/>\s*\[!tldr\].*?\n((?:>.*\n?)*)/);
  if (tldr) {
    return tldr[1]
      .split("\n")
      .map((l) => l.replace(/^>\s?/, "").trim())
      .filter(Boolean)
      .join(" ");
  }
  return item.excerpt;
}

function CardContent({ item }: { item: FeedItem }) {
  const fm = item.frontmatter;
  const title = extractTitle(item);
  const insight = extractInsight(item);

  const thumbnailUrl =
    item.kind === "video" && item.frontmatter["video-id"]
      ? `https://i.ytimg.com/vi/${item.frontmatter["video-id"]}/mqdefault.jpg`
      : null;

  return (
    <div className="flex">
      <div className="flex-1 p-5 min-w-0">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                item.kind === "video"
                  ? "bg-red/15 text-red"
                  : "bg-accent/15 text-accent"
              }`}
            >
              {item.kind}
            </span>
            <h3 className="text-base font-semibold leading-snug text-text group-hover:text-accent transition-colors truncate">
              {title}
            </h3>
          </div>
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

        {insight && (
          <p className="text-sm text-text-muted leading-relaxed mb-3 line-clamp-2">
            {insight}
          </p>
        )}

        <InterestPills interests={fm["matched-interests"] ?? []} />
      </div>

      {thumbnailUrl && (
        <div className="shrink-0 w-40 hidden sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

export function FeedCard({ item }: { item: FeedItem }) {
  const href =
    item.kind === "video"
      ? `/videos/${item.slug}`
      : `/articles/${item.slug}`;

  return (
    <Link href={href} className="block group">
      <div className="rounded-xl border border-border bg-bg-card transition-all hover:border-border-hover hover:bg-bg-hover overflow-hidden">
        <CardContent item={item} />
      </div>
    </Link>
  );
}

export function SelectableFeedCard({
  item,
  selectable,
  selected,
  onToggle,
}: {
  item: FeedItem;
  selectable: boolean;
  selected: boolean;
  onToggle: (slug: string) => void;
}) {
  const href =
    item.kind === "video"
      ? `/videos/${item.slug}`
      : `/articles/${item.slug}`;

  if (!selectable) {
    return (
      <Link href={href} className="block group">
        <div className="rounded-xl border border-border bg-bg-card transition-all hover:border-border-hover hover:bg-bg-hover overflow-hidden">
          <CardContent item={item} />
        </div>
      </Link>
    );
  }

  return (
    <div
      onClick={() => onToggle(item.slug)}
      className={`rounded-xl border bg-bg-card transition-all cursor-pointer overflow-hidden ${
        selected
          ? "border-accent bg-accent/5"
          : "border-border hover:border-border-hover hover:bg-bg-hover"
      }`}
    >
      <div className="flex items-start">
        <div className="pl-4 pt-5 shrink-0">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggle(item.slug)}
            className="h-4 w-4 rounded border-border accent-accent cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        <div className="flex-1 min-w-0">
          <CardContent item={item} />
        </div>
      </div>
    </div>
  );
}
