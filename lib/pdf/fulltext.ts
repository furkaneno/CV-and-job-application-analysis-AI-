// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require("pdf-parse");

/**
 * Extracts the full plain text of a résumé PDF. Used only for the
 * higher-level candidate/job/match AI analysis — the coordinate-based
 * locator in lib/pdf/locate.ts is what drives the actual in-place PDF
 * editing and is unrelated to this.
 */
export async function extractPlainText(pdfBytes: Uint8Array): Promise<string> {
  const data = await pdfParse(Buffer.from(pdfBytes));
  return (data.text as string).trim();
}
