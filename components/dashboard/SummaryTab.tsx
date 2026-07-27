"use client";

import { useAppStore } from "@/lib/store";
import { ApplyToPdfButton } from "@/components/ApplyToPdfButton";

function KeywordPills({ words, tone }: { words: string[]; tone: "added" | "removed" }) {
  if (words.length === 0) return null;
  const cls =
    tone === "added"
      ? "bg-green-500/10 text-green-600 dark:text-green-400"
      : "bg-red-500/10 text-red-600 dark:text-red-400";
  return (
    <div className="flex flex-wrap gap-1.5">
      {words.map((w) => (
        <span key={w} className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
          {tone === "added" ? "+" : "−"}&nbsp;{w}
        </span>
      ))}
    </div>
  );
}

export function SummaryTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const s = analysis.recommendations.summary;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Current summary
          </p>
          <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            {s.current || "No summary section was detected in the résumé."}
          </p>
        </div>
        <div className="rounded-xl2 border border-accent/40 bg-accent/5 p-4 shadow-card dark:shadow-card-dark">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">
            Suggested summary
          </p>
          <p className="text-sm leading-relaxed text-neutral-800 dark:text-neutral-100">
            {s.suggested}
          </p>
        </div>
      </div>

      {s.changeExplanations.length > 0 && (
        <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
          <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Why these changes
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
            {s.changeExplanations.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {s.keywordsAdded.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Keywords added
            </p>
            <KeywordPills words={s.keywordsAdded} tone="added" />
          </div>
        )}
        {s.keywordsRemoved.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Keywords removed
            </p>
            <KeywordPills words={s.keywordsRemoved} tone="removed" />
          </div>
        )}
      </div>

      {s.atsImprovementNote && (
        <p className="rounded-lg bg-panel-light px-3 py-2 text-xs text-neutral-600 dark:bg-panel-dark dark:text-neutral-300">
          <span className="font-semibold">ATS impact: </span>
          {s.atsImprovementNote}
        </p>
      )}

      <ApplyToPdfButton />
    </div>
  );
}
