import { NextRequest, NextResponse } from "next/server";
import { editResumePdf } from "@/lib/pdf/edit";
import type { ApplyToPdfRequestBody } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ApplyToPdfRequestBody;

    if (!body.pdfBase64 || !body.template) {
      return NextResponse.json(
        { error: "Missing PDF data or template metadata." },
        { status: 400 }
      );
    }
    if (!body.template.summaryRegion && !body.template.skillsRegion) {
      return NextResponse.json(
        {
          error:
            "No Summary or Skills section could be located in this résumé, so nothing can be edited."
        },
        { status: 422 }
      );
    }

    const pdfBytes = Buffer.from(body.pdfBase64, "base64");

    const skillsText = body.skills.join(" · ");

    const editedBytes = await editResumePdf(pdfBytes, {
      summaryRegion: body.template.summaryRegion,
      summaryText: body.template.summaryRegion ? body.summary : null,
      skillsRegion: body.template.skillsRegion,
      skillsText: body.template.skillsRegion ? skillsText : null
    });

    const editedBase64 = Buffer.from(editedBytes).toString("base64");

    return NextResponse.json({ pdfBase64: editedBase64 });
  } catch (err) {
    console.error("[/api/pdf/edit]", err);
    return NextResponse.json(
      { error: "Could not generate the edited PDF." },
      { status: 500 }
    );
  }
}
