"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadCV } from "@/components/UploadCV";
import { JobInput } from "@/components/JobInput";
import { AnalyzeButton } from "@/components/AnalyzeButton";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { PDFPreview } from "@/components/PDFPreview";
import { useAppStore } from "@/lib/store";
import { ensureAnonymousUser, isFirebaseConfigured } from "@/lib/firebase";

type RightView = "analysis" | "pdf";

function Home() {
  const { setUid, analysis, analysisStatus } = useAppStore();
  const [rightView, setRightView] = useState<RightView>("pdf");

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    ensureAnonymousUser().then((user) => {
      if (user) setUid(user.uid);
    });
  }, [setUid]);

  useEffect(() => {
    if (analysis) setRightView("analysis");
  }, [analysis]);

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            CV Tailorer AI
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Career advisor, ATS analyzer &amp; résumé optimizer — for every industry.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col gap-5 rounded-xl2 border border-border-light bg-white p-5 shadow-card dark:border-border-dark dark:bg-panel-dark dark:shadow-card-dark lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto scrollbar-thin"
        >
          <UploadCV />
          <JobInput />
          <AnalyzeButton />

          <AnimatePresence>
            {analysisStatus === "error" && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-500"
              >
                Analysis failed. Check your job description and try again.
              </motion.p>
            )}
          </AnimatePresence>

          {analysis && (
            <p className="rounded-lg bg-panel-light px-3 py-2 text-xs text-neutral-500 dark:bg-surface-dark dark:text-neutral-400">
              Full analysis ready — see the Analysis tab on the right. The
              PDF is only updated when you click &quot;Apply&quot; on the
              Summary tab.
            </p>
          )}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex min-h-[70vh] flex-col gap-3"
        >
          <div className="flex gap-1 self-start rounded-full bg-panel-light p-1 dark:bg-panel-dark">
            <button
              onClick={() => setRightView("pdf")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                rightView === "pdf"
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-100"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              PDF Preview
            </button>
            <button
              onClick={() => setRightView("analysis")}
              disabled={!analysis}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                rightView === "analysis"
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-700 dark:text-neutral-100"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              Analysis
            </button>
          </div>

          <div className="flex-1">
            {rightView === "pdf" ? <PDFPreview /> : <Dashboard />}
          </div>
        </motion.section>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <Home />
    </ErrorBoundary>
  );
}
