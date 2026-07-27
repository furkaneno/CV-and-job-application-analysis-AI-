"use client";

import { useAppStore } from "@/lib/store";
import { RelevanceBadge, ReorderBadge } from "./Badge";

export function ProjectsTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const projects = analysis.recommendations.projects;

  if (projects.length === 0) {
    return (
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        No projects were detected on this résumé to give recommendations on.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {projects.map((p, i) => (
        <div
          key={i}
          className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {p.name}
            </p>
            <RelevanceBadge level={p.relevance} />
          </div>
          <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-300">{p.suggestion}</p>
          {p.technologiesToEmphasize.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {p.technologiesToEmphasize.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center rounded-full bg-panel-light px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:bg-surface-dark dark:text-neutral-300"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <ReorderBadge action={p.reorder} />
        </div>
      ))}
    </div>
  );
}
