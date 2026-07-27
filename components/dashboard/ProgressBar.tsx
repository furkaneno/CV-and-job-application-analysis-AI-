"use client";

import { motion } from "framer-motion";

function barColor(value: number): string {
  if (value >= 80) return "#22c55e";
  if (value >= 55) return "#eab308";
  return "#ef4444";
}

export function ProgressBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-neutral-600 dark:text-neutral-300">{label}</span>
        <span className="text-neutral-500 dark:text-neutral-400">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-panel-light dark:bg-border-dark">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: barColor(value) }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
