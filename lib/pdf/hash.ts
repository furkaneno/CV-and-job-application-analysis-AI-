import { createHash } from "crypto";

/**
 * Produces a stable SHA-256 hash of a PDF's raw bytes.
 * Used as the cache key for stored template metadata so an unchanged
 * PDF never needs to be re-analyzed.
 */
export function hashPdfBuffer(buffer: Uint8Array | Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}
