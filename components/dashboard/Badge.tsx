import type { ImpactLevel, DifficultyLevel, RelevanceLevel, ReorderAction } from "@/lib/types";

const IMPACT_STYLES: Record<ImpactLevel, string> = {
  low: "bg-neutral-500/10 text-neutral-500 dark:text-neutral-400",
  medium: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  high: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  "very-high": "bg-red-500/10 text-red-600 dark:text-red-400"
};

const DIFFICULTY_STYLES: Record<DifficultyLevel, string> = {
  beginner: "bg-green-500/10 text-green-600 dark:text-green-400",
  intermediate: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  advanced: "bg-red-500/10 text-red-600 dark:text-red-400"
};

const RELEVANCE_STYLES: Record<RelevanceLevel, string> = {
  high: "bg-green-500/10 text-green-600 dark:text-green-400",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  low: "bg-neutral-500/10 text-neutral-500 dark:text-neutral-400"
};

const REORDER_LABEL: Record<ReorderAction, string> = {
  "move-up": "↑ Move up",
  keep: "Keep in place",
  remove: "Consider removing"
};

function pillClass(extra: string) {
  return `inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${extra}`;
}

export function ImpactBadge({ level }: { level: ImpactLevel }) {
  return <span className={pillClass(IMPACT_STYLES[level])}>{level.replace("-", " ")} impact</span>;
}

export function DifficultyBadge({ level }: { level: DifficultyLevel }) {
  return <span className={pillClass(DIFFICULTY_STYLES[level])}>{level}</span>;
}

export function RelevanceBadge({ level }: { level: RelevanceLevel }) {
  return <span className={pillClass(RELEVANCE_STYLES[level])}>{level} relevance</span>;
}

export function ReorderBadge({ action }: { action: ReorderAction }) {
  const tone =
    action === "remove"
      ? "bg-red-500/10 text-red-600 dark:text-red-400"
      : action === "move-up"
      ? "bg-green-500/10 text-green-600 dark:text-green-400"
      : "bg-neutral-500/10 text-neutral-500 dark:text-neutral-400";
  return <span className={pillClass(tone)}>{REORDER_LABEL[action]}</span>;
}
