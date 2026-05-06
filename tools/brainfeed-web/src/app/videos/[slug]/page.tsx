import { notFound } from "next/navigation";
import Link from "next/link";
import { getVideo } from "@/lib/vault";
import { ScoreBadge } from "@/components/ScoreBar";
import { InterestPills } from "@/components/InterestPills";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default async function VideoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const video = await getVideo(slug);

  if (!video) notFound();

  const fm = video.frontmatter;
  const obsidianUri = `obsidian://open?vault=SecondBrain&file=brainfeed/videos/${slug}`;
  const youtubeUrl = fm["video-id"]
    ? `https://youtube.com/watch?v=${fm["video-id"]}`
    : fm["source-url"];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link
          href="/videos"
          className="text-sm text-text-muted hover:text-accent transition-colors"
        >
          &larr; Back to videos
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-bg-card overflow-hidden">
        {fm["video-id"] && (
          <div className="aspect-video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${fm["video-id"]}`}
              title="Video player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        )}

        <div className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <ScoreBadge score={fm.score ?? 0} />
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <span>{fm.channel || fm.source}</span>
                <span className="text-text-dim">·</span>
                {fm.duration > 0 && (
                  <>
                    <span>{formatDuration(fm.duration)}</span>
                    <span className="text-text-dim">·</span>
                  </>
                )}
                <span>{fm.published}</span>
              </div>
            </div>
            <div className="flex gap-2">
              {youtubeUrl && (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
                >
                  YouTube
                </a>
              )}
              <a
                href={obsidianUri}
                className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text hover:border-border-hover transition-colors"
              >
                Open in Obsidian
              </a>
            </div>
          </div>

          <InterestPills interests={fm["matched-interests"] ?? []} />

          <div className="mt-6">
            <MarkdownRenderer content={video.content} />
          </div>
        </div>
      </div>
    </div>
  );
}
