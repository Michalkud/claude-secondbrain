import Link from "next/link";
import type { Video } from "@/lib/types";
import { ScoreBadge } from "./ScoreBar";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VideoCard({ video }: { video: Video }) {
  const fm = video.frontmatter;
  const isShort = fm["is-short"] || (fm.duration && fm.duration < 60);

  const titleMatch = video.content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : video.slug;

  const thumbnailUrl = fm["video-id"]
    ? `https://i.ytimg.com/vi/${fm["video-id"]}/mqdefault.jpg`
    : null;

  return (
    <Link href={`/videos/${video.slug}`} className="block group">
      <div className="rounded-xl border border-border bg-bg-card overflow-hidden transition-all hover:border-border-hover hover:bg-bg-hover">
        {thumbnailUrl && (
          <div className="relative aspect-video bg-bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
            {fm.duration > 0 && (
              <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-mono text-white">
                {formatDuration(fm.duration)}
              </span>
            )}
            {isShort && (
              <span className="absolute top-2 left-2 rounded bg-red/90 px-1.5 py-0.5 text-xs font-bold text-white">
                SHORT
              </span>
            )}
          </div>
        )}
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="text-sm font-semibold leading-snug text-text group-hover:text-accent transition-colors line-clamp-2">
              {title}
            </h3>
            <ScoreBadge score={fm.score ?? 0} />
          </div>
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span>{fm.channel || fm.source}</span>
            <span className="text-text-dim">·</span>
            <span>{fm.published}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ShortCard({ video }: { video: Video }) {
  const fm = video.frontmatter;
  const titleMatch = video.content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : video.slug;

  const thumbnailUrl = fm["video-id"]
    ? `https://i.ytimg.com/vi/${fm["video-id"]}/mqdefault.jpg`
    : null;

  return (
    <Link href={`/videos/${video.slug}`} className="block group shrink-0">
      <div className="w-36 rounded-xl border border-border bg-bg-card overflow-hidden transition-all hover:border-border-hover">
        {thumbnailUrl && (
          <div className="relative aspect-[9/16] bg-bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-mono text-white">
              {fm.duration ? formatDuration(fm.duration) : "< 1m"}
            </span>
          </div>
        )}
        <div className="p-2">
          <p className="text-xs font-medium text-text line-clamp-2 group-hover:text-accent transition-colors">
            {title}
          </p>
          <p className="text-xs text-text-dim mt-1">{fm.channel || fm.source}</p>
        </div>
      </div>
    </Link>
  );
}
