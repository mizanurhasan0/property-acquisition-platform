/** Magic-byte detection for the allowed upload types (no external dependency). */
export type DetectedMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

const startsWith = (buf: Buffer, bytes: number[], offset = 0): boolean =>
  buf.length >= offset + bytes.length && bytes.every((b, i) => buf[offset + i] === b);

export function detectMime(buf: Buffer): DetectedMime | null {
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // WEBP: "RIFF" <size> "WEBP"
  if (startsWith(buf, [0x52, 0x49, 0x46, 0x46]) && startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8))
    return "image/webp";
  // PDF: "%PDF-" within the first 1024 bytes (spec allows leading junk)
  if (buf.subarray(0, 1024).includes("%PDF-")) return "application/pdf";
  return null;
}
