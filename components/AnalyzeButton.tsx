"use client";

import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useAppStore } from "@/lib/store";
import type { FullAnalysisResult } from "@/lib/types";

export function AnalyzeButton() {
  const { pdfBase64, jobDescription, analysisStatus, setAnalysisStatus, setAnalysis } =
    useAppStore();

  const disabled =
    !pdfBase64 || !jobDescription.trim() || analysisStatus === "analyzing";

  const handleAnalyze = async () => {
    if (!pdfBase64) return;
    if (jobDescription.trim().length < 30) {
      toast.error("The job description looks too short to analyze against.");
      return;
    }

    setAnalysisStatus("analyzing");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdfBase64, jobDescription })
      });
      const body = (await res.json()) as FullAnalysisResult | { error: string };
      if (!res.ok || "error" in body) {
        throw new Error("error" in body ? body.error : "Analysis failed.");
      }
      setAnalysis(body);
      toast.success("Analysis complete.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed.";
      setAnalysisStatus("error", message);
      toast.error(message);
    }
  };

  const label = analysisStatus === "analyzing" ? "Analyzing candidate & job…" : "Analyze match";

  return (
    <motion.button
      onClick={handleAnalyze}
      disabled={disabled}
      whileTap={{ scale: 0.98 }}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
    >
      {analysisStatus === "analyzing" && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
      )}
      {label}
    </motion.button>
  );
}
