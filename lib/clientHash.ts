/**
 * Computes the same SHA-256 hex digest as lib/pdf/hash.ts on the server,
 * using the browser's SubtleCrypto so we can check the Firestore template
 * cache before ever uploading the file.
 */
export async function hashPdfBufferClient(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
