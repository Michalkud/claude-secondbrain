"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface TTSProgress {
  status: "idle" | "loading" | "running" | "done" | "error";
  current: number;
  total: number;
  percent: number;
  current_file: string;
  elapsed_seconds: number;
  eta_seconds: number;
  errors: string[];
}

function formatTime(seconds: number): string {
  if (seconds <= 0) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

const STATUS_LABELS: Record<TTSProgress["status"], string> = {
  idle: "Idle",
  loading: "Loading model",
  running: "Generating",
  done: "Complete",
  error: "Error",
};

const STATUS_COLORS: Record<TTSProgress["status"], string> = {
  idle: "text-text-dim",
  loading: "text-yellow",
  running: "text-accent",
  done: "text-score-high",
  error: "text-score-skip",
};

export default function TTSProgressPage() {
  const [progress, setProgress] = useState<TTSProgress | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const es = new EventSource("/api/tts-progress");

    es.onopen = () => setConnected(true);

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as TTSProgress;
        setProgress(data);
      } catch {
        // ignore parse errors
      }
    };

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects
    };

    return () => es.close();
  }, []);

  const p = progress;
  const isActive = p && (p.status === "running" || p.status === "loading");
  const isDone = p?.status === "done";
  const isError = p?.status === "error";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">TTS Generation</h1>
          <p className="text-sm text-text-muted mt-1">
            XTTS-v2 audio synthesis progress
          </p>
        </div>
        <Link
          href="/podcast"
          className="text-sm text-accent hover:text-accent-hover transition-colors"
        >
          Back to Podcast
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-bg-card p-6">
        {/* Status */}
        <div className="flex items-center gap-3 mb-6">
          {isActive && (
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-accent" />
            </span>
          )}
          {isDone && (
            <span className="inline-flex rounded-full h-3 w-3 bg-score-high" />
          )}
          {isError && (
            <span className="inline-flex rounded-full h-3 w-3 bg-score-skip" />
          )}
          {!p || p.status === "idle" ? (
            <span className="inline-flex rounded-full h-3 w-3 bg-text-dim" />
          ) : null}
          <span className={`text-lg font-semibold ${p ? STATUS_COLORS[p.status] : "text-text-dim"}`}>
            {p ? STATUS_LABELS[p.status] : "Connecting..."}
          </span>
          {!connected && p && (
            <span className="text-xs text-text-dim">(reconnecting...)</span>
          )}
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-mono text-text-muted">
              {p ? `${p.current} / ${p.total} segments` : "— / —"}
            </span>
            <span className="font-mono font-bold text-text">
              {p ? `${p.percent.toFixed(1)}%` : "0%"}
            </span>
          </div>
          <div className="w-full h-3 bg-bg-surface rounded-full overflow-hidden border border-border">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${p?.percent ?? 0}%`,
                background: isDone
                  ? "var(--green)"
                  : isError
                    ? "var(--red)"
                    : "linear-gradient(90deg, var(--accent), var(--accent-hover))",
              }}
            />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="rounded-lg bg-bg-surface border border-border p-3">
            <p className="text-xs text-text-dim mb-1">Elapsed</p>
            <p className="font-mono font-semibold">
              {p ? formatTime(p.elapsed_seconds) : "—"}
            </p>
          </div>
          <div className="rounded-lg bg-bg-surface border border-border p-3">
            <p className="text-xs text-text-dim mb-1">ETA</p>
            <p className="font-mono font-semibold">
              {p ? formatTime(p.eta_seconds) : "—"}
            </p>
          </div>
          <div className="rounded-lg bg-bg-surface border border-border p-3">
            <p className="text-xs text-text-dim mb-1">Current</p>
            <p className="font-mono text-sm truncate">
              {p?.current_file || "—"}
            </p>
          </div>
        </div>

        {/* Done message */}
        {isDone && (
          <div className="rounded-lg bg-score-high/10 border border-score-high/30 p-4 mb-4">
            <p className="text-score-high font-semibold">
              Generation complete!
            </p>
            <p className="text-sm text-text-muted mt-1">
              {p.total} segments synthesized in {formatTime(p.elapsed_seconds)}.
            </p>
            <Link
              href="/podcast"
              className="inline-block mt-3 text-sm text-accent hover:text-accent-hover transition-colors"
            >
              Go to episode &rarr;
            </Link>
          </div>
        )}

        {/* Errors */}
        {p && p.errors.length > 0 && (
          <div className="rounded-lg bg-score-skip/10 border border-score-skip/30 p-4">
            <p className="text-score-skip font-semibold mb-2">
              {p.errors.length} error{p.errors.length !== 1 ? "s" : ""}
            </p>
            <ul className="space-y-1">
              {p.errors.map((err, i) => (
                <li key={i} className="text-xs text-text-muted font-mono">
                  {err}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Idle state */}
        {(!p || p.status === "idle") && (
          <div className="text-center py-8">
            <p className="text-text-muted">No TTS generation in progress.</p>
            <p className="text-sm text-text-dim mt-2">
              Start a generation via <code className="text-accent">/brainfeed-podcast</code> to see progress here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
