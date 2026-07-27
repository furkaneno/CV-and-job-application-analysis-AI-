"use client";

import { useAppStore } from "@/lib/store";
import { DifficultyBadge } from "./Badge";

export function CertificationsTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const certs = analysis.certifications;

  if (certs.length === 0) {
    return (
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        No additional certifications were recommended for this role.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {certs.map((c, i) => (
        <div
          key={i}
          className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {c.name}
            </p>
            <DifficultyBadge level={c.difficulty} />
          </div>
          <p className="mb-3 text-sm text-neutral-600 dark:text-neutral-300">{c.reason}</p>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-panel-light p-2 dark:bg-surface-dark">
              <p className="font-semibold text-neutral-800 dark:text-neutral-100">{c.price}</p>
              <p className="text-neutral-500 dark:text-neutral-400">Price</p>
            </div>
            <div className="rounded-lg bg-panel-light p-2 dark:bg-surface-dark">
              <p className="font-semibold text-neutral-800 dark:text-neutral-100">{c.studyTime}</p>
              <p className="text-neutral-500 dark:text-neutral-400">Study time</p>
            </div>
            <div className="rounded-lg bg-panel-light p-2 dark:bg-surface-dark">
              <p className="font-semibold text-neutral-800 dark:text-neutral-100">
                {c.industryRecognition}
              </p>
              <p className="text-neutral-500 dark:text-neutral-400">Recognition</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
