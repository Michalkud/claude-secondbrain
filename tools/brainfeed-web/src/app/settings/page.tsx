import {
  getScheduleConfig,
  getInterests,
  getVaultStats,
  getLogTail,
} from "@/lib/vault";
import { TriggerButton } from "@/components/TriggerButton";

export default async function SettingsPage() {
  const [config, interests, stats, logTail] = await Promise.all([
    getScheduleConfig(),
    getInterests(),
    getVaultStats(),
    getLogTail(25),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-6">
        {/* Status */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Status</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <StatBox label="Inbox" value={stats.inbox} />
            <StatBox label="Queue" value={stats.queue} />
            <StatBox label="Articles" value={stats.articles} />
            <StatBox label="Videos" value={stats.videos} />
            <StatBox label="Episodes" value={stats.episodes} />
          </div>
        </section>

        {/* Manual Controls */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Manual Controls</h2>
          <div className="flex flex-wrap gap-3">
            <TriggerButton skill="brainfeed-fetch" label="Fetch Now" />
            <TriggerButton skill="brainfeed-score" label="Score Now" />
            <TriggerButton skill="brainfeed-podcast" label="Generate Podcast" />
            <TriggerButton skill="brainfeed-digest" label="Full Digest" />
          </div>
        </section>

        {/* Scoring Config */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Scoring</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ConfigField
              label="Relevance threshold"
              value={config.relevance_threshold}
            />
            <ConfigField
              label="Podcast threshold"
              value={config.podcast_threshold}
            />
            <ConfigField
              label="Batch size"
              value={config.max_score_per_batch}
            />
          </div>
        </section>

        {/* Podcast Config */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Podcast</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ConfigField label="Style" value={config.style} />
            <ConfigField
              label="Target minutes"
              value={config.target_minutes}
            />
            <ConfigField label="Max items" value={config.max_items} />
            <ConfigField label="Host A voice" value={config.voice_host_a} />
            <ConfigField label="Host B voice" value={config.voice_host_b} />
            <ConfigField label="Language" value={config.language} />
          </div>
        </section>

        {/* Interest Profile */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Interest Profile</h2>
          {interests.length === 0 ? (
            <p className="text-sm text-text-muted">
              No interests loaded. Run scoring to generate the profile.
            </p>
          ) : (
            <div className="space-y-2">
              {interests.slice(0, 15).map((i) => (
                <div key={i.topic} className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs text-text-dim font-mono">
                    {i.rank}
                  </span>
                  <div className="flex-1 flex items-center gap-2">
                    <span className="text-sm">{i.topic}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-bg-surface overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${i.weight * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-mono text-text-muted w-8 text-right">
                    {i.weight.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Log */}
        <section className="rounded-xl border border-border bg-bg-card p-5">
          <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
          <pre className="text-xs text-text-muted font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {logTail}
          </pre>
        </section>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-bg-surface border border-border p-3 text-center">
      <p className="text-2xl font-bold font-mono">{value}</p>
      <p className="text-xs text-text-muted mt-1">{label}</p>
    </div>
  );
}

function ConfigField({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg bg-bg-surface border border-border p-3">
      <p className="text-xs text-text-muted mb-1">{label}</p>
      <p className="text-sm font-mono">{value}</p>
    </div>
  );
}
