"use client";

import { useAppStore } from "@/lib/store";
import { DifficultyBadge } from "./Badge";

export function NewProjectsTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const ideas = analysis.newProjectIdeas;

  if (ideas.length === 0) {
    return (
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Your background already covers what this job needs — no new portfolio
        projects were recommended.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {ideas.map((p, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {p.name}
            </p>
            <DifficultyBadge level={p.difficulty} />
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Estimated time: {p.estimatedTime}
          </p>

          {p.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {p.technologies.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent"
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          <dl className="space-y-1.5 text-xs">
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-300">
                Skills gained
              </dt>
              <dd className="text-neutral-500 dark:text-neutral-400">
                {p.skillsGained.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-300">
                Why it improves your ATS score
              </dt>
              <dd className="text-neutral-500 dark:text-neutral-400">{p.atsReason}</dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-300">
                Why recruiters value it
              </dt>
              <dd className="text-neutral-500 dark:text-neutral-400">{p.recruiterValue}</dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-300">
                GitHub / résumé value
              </dt>
              <dd className="text-neutral-500 dark:text-neutral-400">
                {p.githubValue} {p.resumeValue}
              </dd>
            </div>
          </dl>

          {p.learningResources.length > 0 && (
            <div className="mt-auto border-t border-border-light pt-2 dark:border-border-dark">
              <p className="mb-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                Where to learn it
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-neutral-500 dark:text-neutral-400">
                {p.learningResources.map((r, j) => (
                  <li key={j}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
