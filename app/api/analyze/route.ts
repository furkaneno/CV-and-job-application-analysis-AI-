import { NextRequest, NextResponse } from "next/server";
import { extractCandidateProfile, extractJobAnalysis, synthesizeAnalysis } from "@/lib/groq";
import { extractPlainText } from "@/lib/pdf/fulltext";
import type { AnalyzeCareerRequestBody, FullAnalysisResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeCareerRequestBody;

    if (!body.pdfBase64) {
      return NextResponse.json({ error: "No résumé PDF was provided." }, { status: 400 });
    }
    if (!body.jobDescription || body.jobDescription.trim().length < 30) {
      return NextResponse.json(
        { error: "Please provide a fuller job description (at least a few sentences)." },
        { status: 400 }
      );
    }

    const pdfBytes = Buffer.from(body.pdfBase64, "base64");
    const resumeText = await extractPlainText(pdfBytes);

    if (!resumeText || resumeText.trim().length < 50) {
      return NextResponse.json(
        { error: "Couldn't read enough text from this résumé to analyze it." },
        { status: 422 }
      );
    }

    // Steps 1 & 2 (candidate + job extraction) are independent — run them
    // concurrently, then feed both into the step 3+4 synthesis call.
    const [candidateProfile, jobAnalysis] = await Promise.all([
      extractCandidateProfile(resumeText),
      extractJobAnalysis(body.jobDescription)
    ]);

    const {
      matchAnalysis,
      recommendations,
      newProjectIdeas,
      careerRoadmap,
      missingSkills,
      certifications,
      interviewPrep
    } = await synthesizeAnalysis(candidateProfile, jobAnalysis);

    const result: FullAnalysisResult = {
      candidateProfile,
      jobAnalysis,
      matchAnalysis,
      recommendations,
      newProjectIdeas,
      careerRoadmap,
      missingSkills,
      certifications,
      interviewPrep
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/analyze]", err);
    const message =
      err instanceof Error ? err.message : "Something went wrong while analyzing your résumé.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
