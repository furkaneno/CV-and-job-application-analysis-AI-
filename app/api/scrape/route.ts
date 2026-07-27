import { NextRequest, NextResponse } from "next/server";
import { scrapeJobDescription } from "@/lib/scrape";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { url } = (await req.json()) as { url?: string };

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "No URL was provided." }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return NextResponse.json({ error: "That doesn't look like a valid URL." }, { status: 400 });
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return NextResponse.json({ error: "Only http/https URLs are supported." }, { status: 400 });
    }

    const result = await scrapeJobDescription(parsed.toString());

    if (!result.ok) {
      return NextResponse.json(
        { error: result.reason ?? "Could not read the job posting from this URL." },
        { status: 422 }
      );
    }

    return NextResponse.json({ text: result.text });
  } catch (err) {
    console.error("[/api/scrape]", err);
    return NextResponse.json(
      { error: "Something went wrong while fetching the job posting." },
      { status: 500 }
    );
  }
}
