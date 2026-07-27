"use client";

import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";

function Step({
  index,
  title,
  items,
  isLast
}: {
  index: number;
  title: string;
  items: string[];
  isLast: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: index * 0.08 }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white"
        >
          {index + 1}
        </motion.div>
        {!isLast && <div className="w-px flex-1 bg-border-light dark:bg-border-dark" />}
      </div>
      <div className="pb-6">
        <p className="mb-1.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {title}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function RoadmapTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const r = analysis.careerRoadmap;

  const steps = [
    { title: "Next skills to build", items: r.nextSkills },
    { title: "Next projects to ship", items: r.nextProjects },
    { title: "Next certifications", items: r.nextCertifications }
  ].filter((s) => s.items.length > 0);

  return (
    <div className="space-y-5">
      <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Current level
        </p>
        <p className="text-sm text-neutral-800 dark:text-neutral-100">{r.currentLevel}</p>
      </div>

      <div className="rounded-xl2 border border-border-light bg-white p-5 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
        {steps.map((s, i) => (
          <Step key={s.title} index={i} title={s.title} items={s.items} isLast={i === steps.length - 1} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {r.estimatedAtsImprovement && (
          <div className="rounded-xl2 border border-green-500/30 bg-green-500/5 p-4">
            <p className="text-xs font-semibold text-green-600 dark:text-green-400">
              Estimated ATS improvement
            </p>
            <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-200">
              {r.estimatedAtsImprovement}
            </p>
          </div>
        )}
        {r.estimatedEmployabilityImprovement && (
          <div className="rounded-xl2 border border-accent/30 bg-accent/5 p-4">
            <p className="text-xs font-semibold text-accent">Estimated employability improvement</p>
            <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-200">
              {r.estimatedEmployabilityImprovement}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
