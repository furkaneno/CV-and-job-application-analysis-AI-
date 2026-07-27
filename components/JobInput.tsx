"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useAppStore } from "@/lib/store";

export function JobInput() {
  const { jobUrl, setJobUrl, jobDescription, setJobDescription } = useAppStore();
  const [scraping, setScraping] = useState(false);
  const [mode, setMode] = useState<"url" | "paste">("url");

  const handleScrape = async () => {
    if (!jobUrl.trim()) {
      toast.error("Paste a job posting URL first.");
      return;
    }
    setScraping(true);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl.trim() })
      });
      const body = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !body.text) {
        toast.error(body.error ?? "Could not read this job posting.");
        setMode("paste");
        return;
      }
      setJobDescription(body.text);
      toast.success("Job description loaded from URL.");
    } catch {
      toast.error("Network error while fetching the job posting.");
      setMode("paste");
    } finally {
      setScraping(false);
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          2. Target job
        </label>
        <div className="flex gap-1 rounded-full bg-panel-light p-0.5 text-xs dark:bg-panel-dark">
          <button
            onClick={() => setMode("url")}
            className={`rounded-full px-2.5 py-1 transition ${
              mode === "url"
                ? "bg-white shadow-sm dark:bg-neutral-700"
                : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            URL
          </button>
          <button
            onClick={() => setMode("paste")}
            className={`rounded-full px-2.5 py-1 transition ${
              mode === "paste"
                ? "bg-white shadow-sm dark:bg-neutral-700"
                : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            Paste
          </button>
        </div>
      </div>

      {mode === "url" && (
        <div className="mb-3 flex gap-2">
          <input
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            placeholder="https://company.com/careers/job-id"
            className="flex-1 rounded-lg border border-border-light bg-white px-3 py-2 text-sm outline-none transition focus:border-accent dark:border-border-dark dark:bg-panel-dark"
          />
          <button
            onClick={handleScrape}
            disabled={scraping}
            className="whitespace-nowrap rounded-lg bg-panel-light px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-border-light disabled:opacity-50 dark:bg-panel-dark dark:text-neutral-200 dark:hover:bg-border-dark"
          >
            {scraping ? "Fetching…" : "Fetch"}
          </button>
        </div>
      )}

      <textarea
        value={jobDescription}
        onChange={(e) => setJobDescription(e.target.value)}
        placeholder="Paste the job description here…"
        rows={7}
        className="w-full resize-none rounded-lg border border-border-light bg-white px-3 py-2 text-sm outline-none transition focus:border-accent dark:border-border-dark dark:bg-panel-dark"
      />
    </div>
  );
}
