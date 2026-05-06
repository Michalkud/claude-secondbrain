export function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 80
      ? "bg-score-high"
      : score >= 60
        ? "bg-score-mid"
        : score >= 40
          ? "bg-score-low"
          : "bg-score-skip";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-bg-surface overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs font-mono font-medium text-text-muted">
        {score}
      </span>
    </div>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80
      ? "text-score-high border-score-high/30 bg-score-high/10"
      : score >= 60
        ? "text-score-mid border-score-mid/30 bg-score-mid/10"
        : score >= 40
          ? "text-score-low border-score-low/30 bg-score-low/10"
          : "text-score-skip border-score-skip/30 bg-score-skip/10";

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-mono font-bold ${color}`}
    >
      {score}
    </span>
  );
}
