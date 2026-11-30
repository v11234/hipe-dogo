import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { embedHipeLogo } from "./hipeLogo";

export interface ReceiptPdfData {
  universityName: string;
  receiptNumber: string;
  studentName: string;
  matricule: string;
  programme: string;
  academicYear: string;
  method: string;
  phoneNumber: string;
  providerRef: string;
  amountFormatted: string;
  remainingBalanceFormatted: string;
  verifiedAt: string;
}

const HIPE_GREEN = rgb(0.075, 0.275, 0.169);
const HIPE_GOLD = rgb(0.957, 0.655, 0.114);
const TEXT_DARK = rgb(0.08, 0.11, 0.14);
const TEXT_MUTED = rgb(0.38, 0.44, 0.48);
const BORDER_LIGHT = rgb(0.84, 0.87, 0.86);
const BG_SOFT = rgb(0.93, 0.98, 0.95);

export async function generateReceiptPdf(
  data: ReceiptPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 46;
  let y = height - margin;

  // Centered HIPE logo & official header (embedded directly so it works in all runtimes)
  const logoImg = await embedHipeLogo(pdfDoc);
  const dims = logoImg.scaleToFit(180, 62);
  page.drawImage(logoImg, {
    x: (width - dims.width) / 2,
    y: y - dims.height,
    width: dims.width,
    height: dims.height,
  });
  y -= dims.height + 14;

  const drawCentered = (
    text: string,
    cy: number,
    size: number,
    font: typeof fontBold,
    color: typeof HIPE_GREEN
  ) => {
    const tw = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (width - tw) / 2, y: cy, size, font, color });
  };

  drawCentered("OFFICIAL PAYMENT RECEIPT", y, 12, fontBold, HIPE_GREEN);

  y -= 10;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 2,
    color: HIPE_GREEN,
  });
  page.drawLine({
    start: { x: margin, y: y - 3 },
    end: { x: width - margin, y: y - 3 },
    thickness: 1,
    color: HIPE_GOLD,
  });

  y -= 28;

  const rows: [string, string][] = [
    ["Receipt Number", data.receiptNumber],
    ["Student Name", data.studentName],
    ["Matriculation Number", data.matricule],
    ["Programme", data.programme],
    ["Academic Year", data.academicYear],
    ["Payment Channel", data.method],
    ["Mobile Money Phone", data.phoneNumber],
    ["Provider Transaction Ref", data.providerRef],
    ["Verified Date", data.verifiedAt],
  ];

  for (const [label, value] of rows) {
    page.drawText(label, { x: margin, y, size: 10, font: fontRegular, color: TEXT_MUTED });
    const vw = fontBold.widthOfTextAtSize(value, 10);
    page.drawText(value, {
      x: width - margin - vw,
      y,
      size: 10,
      font: fontBold,
      color: TEXT_DARK,
    });
    y -= 8;
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.5,
      color: BORDER_LIGHT,
    });
    y -= 18;
  }

  // Highlighted total box
  y -= 8;
  page.drawRectangle({
    x: margin,
    y: y - 40,
    width: width - margin * 2,
    height: 40,
    color: BG_SOFT,
    borderColor: HIPE_GREEN,
    borderWidth: 1.2,
  });
  page.drawText("AMOUNT PAID", {
    x: margin + 14,
    y: y - 24,
    size: 12,
    font: fontBold,
    color: HIPE_GREEN,
  });
  const aw = fontBold.widthOfTextAtSize(data.amountFormatted, 13);
  page.drawText(data.amountFormatted, {
    x: width - margin - 14 - aw,
    y: y - 24,
    size: 13,
    font: fontBold,
    color: HIPE_GREEN,
  });

  y -= 62;
  page.drawText("Remaining Account Balance", {
    x: margin,
    y,
    size: 10,
    font: fontRegular,
    color: TEXT_MUTED,
  });
  const bw = fontBold.widthOfTextAtSize(data.remainingBalanceFormatted, 10);
  page.drawText(data.remainingBalanceFormatted, {
    x: width - margin - bw,
    y,
    size: 10,
    font: fontBold,
    color: TEXT_DARK,
  });

  page.drawText(
    `Electronically verified by the payment provider and issued by ${data.universityName}.`,
    {
      x: margin,
      y: 42,
      size: 8.5,
      font: fontRegular,
      color: TEXT_MUTED,
    }
  );

  return pdfDoc.save();
}
