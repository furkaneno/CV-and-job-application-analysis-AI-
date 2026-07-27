"use client";

import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { ProgressBar } from "./ProgressBar";

function scoreColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 55) return "#eab308";
  return "#ef4444";
}

function ListCard({
  title,
  items,
  tone
}: {
  title: string;
  items: string[];
  tone: "green" | "amber" | "red";
}) {
  if (items.length === 0) return null;
  const dot = { green: "bg-green-500", amber: "bg-amber-500", red: "bg-red-500" }[tone];

  return (
    <div className="rounded-xl2 border border-border-light bg-white p-4 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark">
      <p className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</p>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-neutral-600 dark:text-neutral-300">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OverviewTab() {
  const analysis = useAppStore((s) => s.analysis);
  if (!analysis) return null;
  const m = analysis.matchAnalysis;

  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (m.overallScore / 100) * circumference;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[220px_1fr]">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center gap-2 rounded-xl2 border border-border-light bg-white p-6 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark"
        >
          <div className="relative h-[130px] w-[130px]">
            <svg width="130" height="130" viewBox="0 0 130 130" className="-rotate-90">
              <circle cx="65" cy="65" r="54" fill="none" stroke="currentColor" strokeWidth="12" className="text-panel-light dark:text-border-dark" />
              <motion.circle
                cx="65"
                cy="65"
                r="54"
                fill="none"
                stroke={scoreColor(m.overallScore)}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
                {m.overallScore}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">Overall match</span>
            </div>
          </div>
          <span className="rounded-full bg-panel-light px-2.5 py-1 text-xs font-medium text-neutral-600 dark:bg-panel-dark dark:text-neutral-300">
            Confidence: {m.confidenceLevel}
          </span>
        </motion.div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl2 border border-border-light bg-white p-5 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark sm:grid-cols-2">
          <ProgressBar label="Technical" value={m.technicalMatch} />
          <ProgressBar label="Experience" value={m.experienceMatch} />
          <ProgressBar label="Education" value={m.educationMatch} />
          <ProgressBar label="Soft skills" value={m.softSkillMatch} />
          <ProgressBar label="Keywords" value={m.keywordMatch} />
          <ProgressBar label="Industry" value={m.industryMatch} />
          <ProgressBar label="Responsibilities" value={m.responsibilityMatch} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ListCard title="Strengths" items={m.strengths} tone="green" />
        <ListCard title="Weaknesses" items={m.weaknesses} tone="amber" />
        <ListCard title="Risks" items={m.risks} tone="red" />
      </div>
    </div>
  );
}
