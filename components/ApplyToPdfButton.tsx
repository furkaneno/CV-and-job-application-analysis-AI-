"use client";

import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useAppStore } from "@/lib/store";

/**
 * Applies the suggested Summary and the "already present + safe to add"
 * skills onto the original PDF, in place — using the same region-locking
 * pdf-lib overlay approach as before. This never touches Experience,
 * Projects, or anything else; only the two fields the app is allowed to
 * physically rewrite in the PDF.
 */
export function ApplyToPdfButton() {
  const { pdfBase64, template, analysis, applyStatus, setApplyStatus, setEditedPdf } =
    useAppStore();

  if (!analysis) return null;

  const disabled = !pdfBase64 || !template || applyStatus === "applying";

  const handleApply = async () => {
    if (!pdfBase64 || !template) return;

    setApplyStatus("applying");
    try {
      const skills = [
        ...analysis.recommendations.skills.alreadyPresent,
        ...analysis.recommendations.skills.safeToAdd.map((s) => s.skill)
      ];

      const res = await fetch("/api/pdf/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfBase64,
          template,
          summary: analysis.recommendations.summary.suggested,
          skills
        })
      });
      const body = (await res.json()) as { pdfBase64?: string; error?: string };
      if (!res.ok || !body.pdfBase64) {
        throw new Error(body.error ?? "Could not generate the edited PDF.");
      }
      setEditedPdf(body.pdfBase64);
      toast.success("Applied to PDF.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not apply changes.";
      setApplyStatus("error");
      toast.error(message);
    }
  };

  return (
    <motion.button
      onClick={handleApply}
      disabled={disabled}
      whileTap={{ scale: 0.98 }}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-accent px-4 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent/5 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {applyStatus === "applying" && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      )}
      {applyStatus === "applying"
        ? "Applying to PDF…"
        : "Apply suggested Summary & Skills to PDF"}
    </motion.button>
  );
}
