"use client";

export type OutputType = "article" | "podcast" | "both";

interface ActionBarProps {
  count: number;
  outputType: OutputType;
  onOutputTypeChange: (type: OutputType) => void;
  onGenerate: () => void;
  onClear: () => void;
  loading: boolean;
}

export function ActionBar({
  count,
  outputType,
  onOutputTypeChange,
  onGenerate,
  onClear,
  loading,
}: ActionBarProps) {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-bg/95 backdrop-blur-md">
      <div className="mx-auto max-w-3xl flex items-center justify-between px-4 py-3 gap-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">
            {count} item{count !== 1 ? "s" : ""} selected
          </span>
          <button
            onClick={onClear}
            className="text-xs text-text-muted hover:text-text transition-colors"
          >
            Clear
          </button>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={outputType}
            onChange={(e) => onOutputTypeChange(e.target.value as OutputType)}
            className="rounded-lg border border-border bg-bg-surface px-3 py-1.5 text-sm text-text focus:outline-none focus:border-accent"
          >
            <option value="article">Article</option>
            <option value="podcast">Podcast</option>
            <option value="both">Both</option>
          </select>

          <button
            onClick={onGenerate}
            disabled={loading}
            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Generating..." : "Generate"}
          </button>
        </div>
      </div>
    </div>
  );
}
