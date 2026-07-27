"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import { useAppStore } from "@/lib/store";
import { fileToBase64 } from "@/lib/clientUtils";
import { hashPdfBufferClient } from "@/lib/clientHash";
import {
  ensureAnonymousUser,
  loadTemplateMetadata,
  saveTemplateMetadata,
  isFirebaseConfigured
} from "@/lib/firebase";
import type { AnalyzeResponseBody } from "@/lib/types";

export function UploadCV() {
  const {
    uid,
    setUid,
    fileName,
    uploadStatus,
    uploadError,
    setUpload,
    setUploadStatus
  } = useAppStore();
  const [dragActive, setDragActive] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf") {
        toast.error("Please upload a PDF file.");
        return;
      }

      setUploadStatus("uploading");

      try {
        const currentUid = uid ?? (await ensureAnonymousUser())?.uid ?? null;
        if (currentUid && currentUid !== uid) setUid(currentUid);

        const pdfBase64 = await fileToBase64(file);
        const hash = await hashPdfBufferClient(file);

        setUploadStatus("analyzing");

        let template = null;
        let cached = false;

        if (currentUid && isFirebaseConfigured()) {
          template = await loadTemplateMetadata(currentUid, hash).catch(() => null);
          cached = Boolean(template);
        }

        if (!template) {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch("/api/pdf/analyze", { method: "POST", body: formData });
          const body = (await res.json()) as AnalyzeResponseBody | { error: string };
          if (!res.ok || "error" in body) {
            throw new Error("error" in body ? body.error : "Analysis failed.");
          }
          template = body.template;

          if (currentUid && isFirebaseConfigured()) {
            await saveTemplateMetadata(currentUid, template).catch(() => undefined);
          }
        }

        if (!template.summaryRegion && !template.skillsRegion) {
          toast.error(
            "Couldn't find a Summary or Skills section in this résumé. Try a different PDF."
          );
          setUploadStatus("error", "No Summary or Skills section detected.");
          return;
        }

        setUpload({ fileName: file.name, pdfBase64, templateHash: hash, template });
        toast.success(cached ? "Template loaded from cache." : "Résumé analyzed.");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        setUploadStatus("error", message);
        toast.error(message);
      }
    },
    [uid, setUid, setUpload, setUploadStatus]
  );

  const onDrop = useCallback(
    (accepted: File[]) => {
      const file = accepted[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    onDropAccepted: () => setDragActive(false),
    onDropRejected: () => {
      setDragActive(false);
      toast.error("Only a single PDF file is accepted.");
    }
  });

  const isBusy = uploadStatus === "uploading" || uploadStatus === "analyzing";

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-neutral-500 dark:text-neutral-400">
        1. Upload your résumé
      </label>
      <div
        {...getRootProps()}
        className={`cursor-pointer select-none rounded-xl2 border-2 border-dashed p-6 text-center transition-all active:scale-[0.99] ${
          isDragActive || dragActive
            ? "border-accent bg-accent/5"
            : "border-border-light dark:border-border-dark hover:border-accent/60"
        }`}
      >
        <input {...getInputProps()} />
        {isBusy ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {uploadStatus === "uploading" ? "Reading PDF…" : "Locating Summary & Skills…"}
            </p>
          </div>
        ) : fileName ? (
          <div className="py-2">
            <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
              📄 {fileName}
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Drop another PDF to replace it
            </p>
          </div>
        ) : (
          <div className="py-4">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
              Drop your résumé PDF here
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              or click to browse — PDF only
            </p>
          </div>
        )}
      </div>
      {uploadStatus === "error" && uploadError && (
        <p className="mt-2 text-xs text-red-500">{uploadError}</p>
      )}
    </div>
  );
}
