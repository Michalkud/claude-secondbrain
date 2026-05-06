"use client";

import { useState, useCallback } from "react";

interface Props {
  skill: string;
  label: string;
  args?: string;
}

export function TriggerButton({ skill, label, args }: Props) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const trigger = useCallback(async () => {
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch("/api/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill, args }),
      });
      const data = await res.json();
      setResult(data.message || "Done");
    } catch (e) {
      setResult(`Error: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setRunning(false);
    }
  }, [skill, args]);

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={trigger}
        disabled={running}
        className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {running ? "Running..." : label}
      </button>
      {result && (
        <span className="text-xs text-text-muted">{result}</span>
      )}
    </div>
  );
}
