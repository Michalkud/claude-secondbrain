import fs from "fs/promises";
import Link from "next/link";
import { getEpisodes, getQueueItems, getScript } from "@/lib/vault";
import { AudioPlayer } from "@/components/AudioPlayer";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { TriggerButton } from "@/components/TriggerButton";

async function isTTSActive(): Promise<{ active: boolean; percent: number }> {
  try {
    const raw = await fs.readFile("/tmp/brainfeed-tts-progress.json", "utf-8");
    const data = JSON.parse(raw);
    const active = data.status === "running" || data.status === "loading";
    return { active, percent: data.percent ?? 0 };
  } catch {
    return { active: false, percent: 0 };
  }
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default async function PodcastPage() {
  const [episodes, queueItems, tts] = await Promise.all([
    getEpisodes(),
    getQueueItems(),
    isTTSActive(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* TTS progress banner */}
      {tts.active && (
        <Link
          href="/podcast/progress"
          className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 p-4 mb-6 hover:bg-accent/15 transition-colors"
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-accent" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-accent">
              TTS generation in progress — {tts.percent.toFixed(1)}%
            </p>
            <p className="text-xs text-text-muted">Click to view live progress</p>
          </div>
          <span className="text-accent">&rarr;</span>
        </Link>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Podcast</h1>
          <p className="text-sm text-text-muted mt-1">
            {episodes.length} episode{episodes.length !== 1 ? "s" : ""}
          </p>
        </div>
        <TriggerButton skill="brainfeed-podcast" label="Generate Episode" />
      </div>

      {/* Queue preview */}
      {queueItems.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Queue</h2>
          <div className="rounded-xl border border-border bg-bg-card p-4">
            <p className="text-sm text-text-muted mb-2">
              {queueItems.length} item{queueItems.length !== 1 ? "s" : ""}{" "}
              ready for next episode
            </p>
            <ul className="space-y-1">
              {queueItems.map((item) => {
                const name = item.split("/").pop()?.replace(/\.md$/, "") || item;
                return (
                  <li key={item} className="text-sm text-text-muted">
                    <span className="text-text-dim mr-2">-</span>
                    {name}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Episodes */}
      {episodes.length === 0 ? (
        <div className="rounded-xl border border-border bg-bg-card p-12 text-center">
          <p className="text-text-muted">No episodes yet.</p>
          <p className="text-sm text-text-dim mt-2">
            {queueItems.length >= 3
              ? "Queue has enough items. Click Generate Episode to create one."
              : `Need at least 3 items in queue (currently ${queueItems.length}). Run /brainfeed-score first.`}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {await Promise.all(
            episodes.map(async (ep) => {
              const fm = ep.frontmatter;
              const audioFilename = `${ep.slug}.mp3`;
              const audioSrc = `/api/audio/${audioFilename}`;

              // Load script if episode references one
              const scriptSlug =
                fm.script?.replace(/\.md$/, "").split("/").pop() ?? ep.slug;
              const scriptContent = await getScript(scriptSlug);

              return (
                <div
                  key={ep.slug}
                  className="rounded-xl border border-border bg-bg-card overflow-hidden"
                >
                  <div className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-mono font-bold text-accent">
                        EP {fm.episode}
                      </span>
                      <h3 className="text-base font-semibold">{fm.title}</h3>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-text-muted mb-4">
                      {fm.duration > 0 && (
                        <span>{formatDuration(fm.duration)}</span>
                      )}
                      <span className="text-text-dim">·</span>
                      <span>{fm.style}</span>
                      {fm.language && (
                        <>
                          <span className="text-text-dim">·</span>
                          <span>{fm.language}</span>
                        </>
                      )}
                      <span className="text-text-dim">·</span>
                      <span>{fm.created}</span>
                      <span className="text-text-dim">·</span>
                      <span>
                        {(fm.sources ?? []).length} source
                        {(fm.sources ?? []).length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <AudioPlayer src={audioSrc} title={fm.title} />

                    {/* Show notes */}
                    <details className="mt-4">
                      <summary className="text-sm font-medium text-accent cursor-pointer hover:text-accent-hover transition-colors">
                        Show notes
                      </summary>
                      <div className="mt-3">
                        <MarkdownRenderer content={ep.content} />
                      </div>
                    </details>

                    {/* Full transcript from script file */}
                    {scriptContent && (
                      <details className="mt-3">
                        <summary className="text-sm font-medium text-cyan cursor-pointer hover:text-accent-hover transition-colors">
                          Full transcript
                        </summary>
                        <div className="mt-3 prose max-h-[70vh] overflow-y-auto rounded-lg bg-bg-surface border border-border p-4">
                          <MarkdownRenderer content={scriptContent} />
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
