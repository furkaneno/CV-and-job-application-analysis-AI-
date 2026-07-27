"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/lib/store";
import { base64ToBlobUrl } from "@/lib/clientUtils";

export function PDFPreview() {
  const { pdfBase64, editedPdfBase64, fileName } = useAppStore();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const activeBase64 = editedPdfBase64 ?? pdfBase64;
  const isEdited = Boolean(editedPdfBase64);

  useEffect(() => {
    if (!activeBase64) {
      setBlobUrl(null);
      return;
    }
    const url = base64ToBlobUrl(activeBase64);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [activeBase64]);

  const downloadName = useMemo(() => {
    if (!fileName) return "tailored-resume.pdf";
    return fileName.replace(/\.pdf$/i, "") + (isEdited ? "-tailored.pdf" : ".pdf");
  }, [fileName, isEdited]);

  if (!blobUrl) {
    return (
      <div className="flex h-full min-h-[60vh] flex-col items-center justify-center rounded-xl2 border border-dashed border-border-light text-center dark:border-border-dark">
        <div className="text-4xl">📄</div>
        <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          Your résumé preview will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <AnimatePresence mode="wait">
          <motion.span
            key={isEdited ? "edited" : "original"}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              isEdited
                ? "bg-accent/10 text-accent"
                : "bg-panel-light text-neutral-500 dark:bg-panel-dark dark:text-neutral-400"
            }`}
          >
            {isEdited ? "● Tailored preview" : "○ Original — not yet tailored"}
          </motion.span>
        </AnimatePresence>
        <a
          href={blobUrl}
          download={downloadName}
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
        >
          Download PDF
        </a>
      </div>
      <div className="pdf-embed-shadow flex-1 overflow-hidden rounded-xl2 bg-white">
        <object data={blobUrl} type="application/pdf" className="h-full w-full min-h-[70vh]">
          <p className="p-6 text-sm text-neutral-500">
            Your browser can&apos;t preview PDFs inline.{" "}
            <a href={blobUrl} className="text-accent underline" download={downloadName}>
              Download it instead
            </a>
            .
          </p>
        </object>
      </div>
    </div>
  );
}
