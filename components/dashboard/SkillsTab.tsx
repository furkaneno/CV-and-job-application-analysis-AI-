"use client";

import { useAppStore } from "@/lib/store";
import { ImpactBadge } from "./Badge";
import type { SkillRecommendationItem } from "@/lib/types";

function SkillGroup({
  title,
  description,
  items,
  tone
}: {
  title: string;
  description: string;
  items: SkillRecommendationItem[];
  tone: "green" | "red" | "amber";
}) {
  if (items.length === 0) return null;
  const border = {
    green: "border-green-500/30",
    red: "border-red-500/30",
    amber: "border-amber-500/30"
  }[tone];

  return (
    <div className={`rounded-xl2 border ${border} bg-white p-4 shadow-card dark:bg-panel-dark dark:shadow-card-dark`}>
      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</p>
      <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">{description}</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex flex-col gap-1 rounded-lg bg-panel-light p-2.5 dark:bg-surface-dark sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                {item.skill}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.reason}</p>
            </div>
            <ImpactBadge level={item.impact} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkillsTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const skills = analysis.recommendations.skills;
  const tiers = analysis.missingSkills;

  const tierGroups: { label: string; items: string[]; cls: string }[] = [
    { label: "Critical", items: tiers.critical, cls: "bg-red-500/10 text-red-600 dark:text-red-400" },
    { label: "Important", items: tiers.important, cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
    { label: "Optional", items: tiers.optional, cls: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    { label: "Nice to have", items: tiers.niceToHave, cls: "bg-neutral-500/10 text-neutral-500 dark:text-neutral-400" }
  ].filter((t) => t.items.length > 0);

  return (
    <div className="space-y-4">
      {tierGroups.length > 0 && (
        <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
          <p className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Missing skills, by priority
          </p>
          <div className="space-y-2.5">
            {tierGroups.map((t) => (
              <div key={t.label}>
                <p className="mb-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {t.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {t.items.map((s) => (
                    <span key={s} className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${t.cls}`}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {skills.alreadyPresent.length > 0 && (
        <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
          <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Already present
          </p>
          <div className="flex flex-wrap gap-1.5">
            {skills.alreadyPresent.map((s) => (
              <span
                key={s}
                className="inline-flex items-center rounded-full bg-panel-light px-2.5 py-1 text-xs font-medium text-neutral-600 dark:bg-surface-dark dark:text-neutral-300"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <SkillGroup
        title="Safe to add"
        description="Reasonably supported by what's already in your résumé."
        items={skills.safeToAdd}
        tone="green"
      />
      <SkillGroup
        title="Do not add"
        description="Would not be truthfully supportable — don't claim these."
        items={skills.doNotAdd}
        tone="red"
      />
      <SkillGroup
        title="Missing"
        description="The job wants these and your background doesn't support them yet — see the Roadmap tab for how to close the gap."
        items={skills.missing}
        tone="amber"
      />
    </div>
  );
}
