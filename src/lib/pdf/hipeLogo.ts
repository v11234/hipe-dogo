import fs from "fs";
import path from "path";
import { PDFDocument, PDFImage } from "pdf-lib";

let cachedLogoBytes: Uint8Array | null = null;

function getLogoBytes(): Uint8Array {
  if (cachedLogoBytes) return cachedLogoBytes;

  const candidates = [
    path.resolve(process.cwd(), "public", "hipe-logo.jpg"),
    path.resolve(__dirname, "..", "..", "..", "public", "hipe-logo.jpg"),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const buf = fs.readFileSync(p);
      // Copy into a fresh Uint8Array so byteOffset is guaranteed 0 (prevents SOI not found in JPEG)
      cachedLogoBytes = Uint8Array.from(buf);
      return cachedLogoBytes;
    }
  }

  throw new Error("HIPE logo file (public/hipe-logo.jpg) not found.");
}

export async function embedHipeLogo(pdfDoc: PDFDocument): Promise<PDFImage> {
  const bytes = getLogoBytes();
  return pdfDoc.embedJpg(bytes);
}
