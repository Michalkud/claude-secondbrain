import { getVideos } from "@/lib/vault";
import { VideoCard, ShortCard } from "@/components/VideoCard";

export default async function VideosPage() {
  const allVideos = await getVideos();

  const shorts = allVideos.filter(
    (v) => v.frontmatter["is-short"] || (v.frontmatter.duration && v.frontmatter.duration < 60)
  );
  const videos = allVideos.filter(
    (v) => !v.frontmatter["is-short"] && (!v.frontmatter.duration || v.frontmatter.duration >= 60)
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Videos</h1>
        <p className="text-sm text-text-muted mt-1">
          {allVideos.length} video{allVideos.length !== 1 ? "s" : ""}
          {shorts.length > 0 && ` (${shorts.length} shorts)`}
        </p>
      </div>

      {allVideos.length === 0 ? (
        <div className="rounded-xl border border-border bg-bg-card p-12 text-center">
          <p className="text-text-muted">No videos yet.</p>
          <p className="text-sm text-text-dim mt-2">
            Run <code className="text-accent">/brainfeed-score</code> to
            process inbox items into rich notes.
          </p>
        </div>
      ) : (
        <>
          {shorts.length > 0 && (
            <section className="mb-8">
              <h2 className="text-lg font-semibold mb-4">Shorts</h2>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {shorts.map((v) => (
                  <ShortCard key={v.slug} video={v} />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4">Videos</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {videos.map((v) => (
                <VideoCard key={v.slug} video={v} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
