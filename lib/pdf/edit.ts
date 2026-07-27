import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import type { SectionRegion } from "@/lib/types";

function pickFont(region: SectionRegion) {
  if (region.fontFamily === "times") {
    return region.bold ? StandardFonts.TimesRomanBold : StandardFonts.TimesRoman;
  }
  if (region.fontFamily === "courier") {
    return region.bold ? StandardFonts.CourierBold : StandardFonts.Courier;
  }
  return region.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica;
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const width = font.widthOfTextAtSize(candidate, fontSize);
    if (width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Covers a region with a white rectangle (matching the page background)
 * then draws the replacement text inside it using the original font
 * family/weight, wrapping and auto-shrinking to fit the original box.
 * This never redraws the resume — only the targeted region is touched.
 */
function drawRegionText(
  page: PDFPage,
  region: SectionRegion,
  text: string,
  font: PDFFont
) {
  // Cover the original content. A small padding avoids leaving slivers
  // of old glyphs at the box edges.
  const pad = 2;
  page.drawRectangle({
    x: region.x - pad,
    y: region.y - pad,
    width: region.width + pad * 2,
    height: region.height + pad * 2,
    color: rgb(1, 1, 1)
  });

  let fontSize = region.fontSize;
  let lineHeight = region.lineHeight;
  let lines = wrapText(text, font, fontSize, region.width);

  // Shrink font until the wrapped text fits the original box height,
  // down to a sane minimum so text never becomes illegible.
  const minFontSize = Math.max(6, region.fontSize - 3);
  while (lines.length * lineHeight > region.height && fontSize > minFontSize) {
    fontSize -= 0.5;
    lineHeight = fontSize * 1.4;
    lines = wrapText(text, font, fontSize, region.width);
  }

  let cursorY = region.y + region.height - fontSize;
  for (const line of lines) {
    if (cursorY < region.y - lineHeight) break; // never spill past the box
    page.drawText(line, {
      x: region.x,
      y: cursorY,
      size: fontSize,
      font,
      color: rgb(0.1, 0.1, 0.12)
    });
    cursorY -= lineHeight;
  }
}

export interface EditPlan {
  summaryRegion: SectionRegion | null;
  summaryText: string | null;
  skillsRegion: SectionRegion | null;
  skillsText: string | null;
}

export async function editResumePdf(pdfBytes: Uint8Array, plan: EditPlan): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes);
  const pages = doc.getPages();

  if (plan.summaryRegion && plan.summaryText) {
    const page = pages[plan.summaryRegion.page];
    if (page) {
      const font = await doc.embedFont(pickFont(plan.summaryRegion));
      drawRegionText(page, plan.summaryRegion, plan.summaryText, font);
    }
  }

  if (plan.skillsRegion && plan.skillsText) {
    const page = pages[plan.skillsRegion.page];
    if (page) {
      const font = await doc.embedFont(pickFont(plan.skillsRegion));
      drawRegionText(page, plan.skillsRegion, plan.skillsText, font);
    }
  }

  return doc.save();
}
