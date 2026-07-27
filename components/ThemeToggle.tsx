"use client";

import { motion } from "framer-motion";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return <div className="h-9 w-16 rounded-full bg-panel-light dark:bg-panel-dark" />;
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      className="relative flex h-9 w-16 items-center rounded-full bg-panel-light px-1 transition-colors dark:bg-panel-dark border border-border-light dark:border-border-dark"
    >
      <motion.div
        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs shadow dark:bg-neutral-800"
        animate={{ x: isDark ? 28 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        {isDark ? "🌙" : "☀️"}
      </motion.div>
    </button>
  );
}
