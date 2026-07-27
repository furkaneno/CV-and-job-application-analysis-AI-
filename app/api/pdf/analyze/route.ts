import { NextRequest, NextResponse } from "next/server";
import { hashPdfBuffer } from "@/lib/pdf/hash";
import { extractTextRuns } from "@/lib/pdf/extract";
import { locateSections } from "@/lib/pdf/locate";
import type { AnalyzeResponseBody, TemplateMetadata } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No PDF file was provided." }, { status: 400 });
    }
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const hash = hashPdfBuffer(bytes);

    // Note: the actual cache lookup (by hash, per-user) happens client-side
    // against Firestore before this route is even called. This route always
    // performs a fresh analysis and returns metadata the client can cache.
    const pages = await extractTextRuns(bytes);
    const firstPage = pages[0];

    if (!firstPage) {
      return NextResponse.json({ error: "The PDF appears to have no pages." }, { status: 422 });
    }

    const { summaryRegion, skillsRegion, debug } = locateSections(pages);

    const template: TemplateMetadata = {
      hash,
      pageWidth: firstPage.width,
      pageHeight: firstPage.height,
      summaryRegion,
      skillsRegion,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    const body: AnalyzeResponseBody = { hash, cached: false, template, locatorDebug: debug };
    return NextResponse.json(body);
  } catch (err) {
    console.error("[/api/pdf/analyze]", err);
    return NextResponse.json(
      { error: "Could not analyze this PDF. It may be scanned, encrypted, or corrupted." },
      { status: 500 }
    );
  }
}
