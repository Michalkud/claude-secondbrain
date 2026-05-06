"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface Props {
  sources: string[];
  tags: string[];
}

export function ArticleFilters({ sources, tags }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSort = searchParams.get("sort") || "score";
  const currentSource = searchParams.get("source") || "";
  const currentMinScore = searchParams.get("min") || "";
  const currentTag = searchParams.get("tag") || "";

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        value={currentSort}
        onChange={(e) => update("sort", e.target.value)}
        className="rounded-md border border-border bg-bg-card px-3 py-1.5 text-sm text-text focus:outline-none focus:border-accent"
      >
        <option value="score">Sort: Score</option>
        <option value="date">Sort: Date</option>
        <option value="source">Sort: Source</option>
      </select>

      <select
        value={currentSource}
        onChange={(e) => update("source", e.target.value)}
        className="rounded-md border border-border bg-bg-card px-3 py-1.5 text-sm text-text focus:outline-none focus:border-accent"
      >
        <option value="">All Sources</option>
        {sources.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <select
        value={currentTag}
        onChange={(e) => update("tag", e.target.value)}
        className="rounded-md border border-border bg-bg-card px-3 py-1.5 text-sm text-text focus:outline-none focus:border-accent"
      >
        <option value="">All Tags</option>
        {tags.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <input
        type="number"
        placeholder="Min score"
        value={currentMinScore}
        onChange={(e) => update("min", e.target.value)}
        className="w-24 rounded-md border border-border bg-bg-card px-3 py-1.5 text-sm text-text placeholder:text-text-dim focus:outline-none focus:border-accent"
      />
    </div>
  );
}
