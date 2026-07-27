import type { TextRun } from "@/lib/types";

// The legacy build works in a plain Node runtime (no DOM/worker required),
// which is what Next.js API routes run in.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfjs = require("pdfjs-dist/legacy/build/pdf.js");

export interface PageRuns {
  page: number;
  width: number;
  height: number;
  runs: TextRun[];
}

/**
 * Extracts every text run on every page of a PDF along with its precise
 * bounding box in PDF user-space coordinates (origin at bottom-left).
 * This is the raw material used to locate the Summary / Skills sections.
 */
export async function extractTextRuns(pdfBytes: Uint8Array): Promise<PageRuns[]> {
  const loadingTask = pdfjs.getDocument({
    data: pdfBytes,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true
  });
  const doc = await loadingTask.promise;
  const pages: PageRuns[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();

    const runs: TextRun[] = [];
    for (const item of content.items as any[]) {
      if (!("str" in item) || item.str.trim().length === 0) continue;
      const transform = item.transform as [number, number, number, number, number, number];
      const [a, b, , , e, f] = transform;
      const fontSize = Math.hypot(a, b);
      // pdf.js transform gives the baseline origin; convert to a top-left
      // oriented box measured from the bottom of the page (PDF space).
      const x = e;
      const y = f;
      const width = item.width ?? fontSize * item.str.length * 0.5;
      const height = item.height ?? fontSize;

      runs.push({
        text: item.str,
        x,
        y,
        width,
        height,
        fontSize,
        fontName: item.fontName ?? "unknown"
      });
    }

    pages.push({
      page: pageNum - 1,
      width: viewport.width,
      height: viewport.height,
      runs
    });
  }

  return pages;
}
