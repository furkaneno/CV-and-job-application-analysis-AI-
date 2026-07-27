"use client";

import { useAppStore } from "@/lib/store";
import { ExpandableCard } from "./ExpandableCard";
import { ImpactBadge } from "./Badge";

export function ExperienceTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const entries = analysis.recommendations.experience;

  if (entries.length === 0) {
    return (
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        No experience entries were detected to give recommendations on.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((e, i) => (
        <ExpandableCard
          key={i}
          title={`${e.title}${e.company ? ` — ${e.company}` : ""}`}
          headerRight={<ImpactBadge level={e.impact} />}
          defaultOpen={i === 0}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Original
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
                {e.originalBullets.map((b, j) => (
                  <li key={j}>{b}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
                Suggested
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-neutral-800 dark:text-neutral-100">
                {e.suggestedBullets.map((b, j) => (
                  <li key={j}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
          {e.reasoning.length > 0 && (
            <div className="mt-3 rounded-lg bg-panel-light p-3 dark:bg-surface-dark">
              <p className="mb-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                Why
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-500 dark:text-neutral-400">
                {e.reasoning.map((r, j) => (
                  <li key={j}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </ExpandableCard>
      ))}
    </div>
  );
}
