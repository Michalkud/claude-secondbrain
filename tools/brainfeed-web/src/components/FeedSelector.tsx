"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { FeedItem, GenerationJob } from "@/lib/types";
import { SelectableFeedCard } from "./FeedCard";
import { ActionBar, type OutputType } from "./ActionBar";

interface FeedSelectorProps {
  items: FeedItem[];
}

function JobStatus({ jobs }: { jobs: GenerationJob[] }) {
  const active = jobs.filter(
    (j) => j.status === "queued" || j.status === "running"
  );
  const done = jobs.filter((j) => j.status === "done");
  const errored = jobs.filter((j) => j.status === "error");

  if (jobs.length === 0) return null;

  return (
    <div className="mb-4 rounded-lg border border-border bg-bg-surface px-4 py-3">
      <div className="flex items-center gap-3 text-sm">
        {active.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-yellow animate-pulse" />
            {active.length} generating
          </span>
        )}
        {done.length > 0 && (
          <span className="flex items-center gap-1.5 text-score-high">
            <span className="inline-block h-2 w-2 rounded-full bg-green" />
            {done.length} done
          </span>
        )}
        {errored.length > 0 && (
          <span className="flex items-center gap-1.5 text-red">
            <span className="inline-block h-2 w-2 rounded-full bg-red" />
            {errored.length} failed
          </span>
        )}
      </div>
    </div>
  );
}

export function FeedSelector({ items }: FeedSelectorProps) {
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [outputType, setOutputType] = useState<OutputType>("article");
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const toggle = useCallback((slug: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelected(new Set());
    setSelectMode(false);
  }, []);

  // Poll for job status
  const startPolling = useCallback(() => {
    if (pollingRef.current) return;
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch("/api/jobs");
        if (res.ok) {
          const data = await res.json();
          setJobs(data.jobs ?? []);

          // Stop polling when no active jobs
          const hasActive = (data.jobs ?? []).some(
            (j: GenerationJob) =>
              j.status === "queued" || j.status === "running"
          );
          if (!hasActive && pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
        }
      } catch {
        // ignore polling errors
      }
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const handleGenerate = useCallback(async () => {
    if (selected.size === 0) return;
    setLoading(true);

    const payload = items
      .filter((item) => selected.has(item.slug))
      .map((item) => ({
        slug: item.slug,
        kind: item.kind,
        outputs:
          outputType === "both"
            ? ["article", "podcast"]
            : [outputType],
      }));

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: payload }),
      });
      const data = await res.json();
      if (res.ok) {
        setJobs(data.jobs ?? []);
        clearSelection();
        startPolling();
      }
    } catch {
      // network error
    } finally {
      setLoading(false);
    }
  }, [selected, items, outputType, clearSelection, startPolling]);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Feed</h1>
          <p className="text-sm text-text-muted mt-1">
            {items.length} items · sorted by relevance
          </p>
        </div>
        <button
          onClick={() => {
            if (selectMode) clearSelection();
            else setSelectMode(true);
          }}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            selectMode
              ? "bg-accent/15 text-accent"
              : "text-text-muted hover:text-text hover:bg-bg-hover"
          }`}
        >
          {selectMode ? "Cancel" : "Select"}
        </button>
      </div>

      <JobStatus jobs={jobs} />

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <SelectableFeedCard
            key={item.slug}
            item={item}
            selectable={selectMode}
            selected={selected.has(item.slug)}
            onToggle={toggle}
          />
        ))}
      </div>

      {items.length === 0 && (
        <div className="text-center py-16 text-text-muted">
          <p>No scored items yet.</p>
          <p className="text-sm mt-1">
            Run <code className="text-accent">/brainfeed-fetch</code> and{" "}
            <code className="text-accent">/brainfeed-score</code> to populate
            the feed.
          </p>
        </div>
      )}

      <ActionBar
        count={selected.size}
        outputType={outputType}
        onOutputTypeChange={setOutputType}
        onGenerate={handleGenerate}
        onClear={clearSelection}
        loading={loading}
      />

      {/* Bottom padding when action bar is visible */}
      {selected.size > 0 && <div className="h-16" />}
    </>
  );
}
