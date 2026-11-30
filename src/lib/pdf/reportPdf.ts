import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { embedHipeLogo } from "./hipeLogo";

export interface ExecutiveReportPdfData {
  universityName: string;
  generatedAt: string;
  passRate: number;
  totalBilled: string;
  totalCollected: string;
  outstandingArrears: string;
  verifiedPaymentsCount: number;
  programmes: {
    name: string;
    facultyCode: string;
    departmentName: string;
    studentsCount: number;
    coursesCount: number;
  }[];
}

const HIPE_GREEN = rgb(0.075, 0.275, 0.169);
const HIPE_GOLD = rgb(0.957, 0.655, 0.114);
const TEXT_DARK = rgb(0.08, 0.11, 0.14);
const TEXT_MUTED = rgb(0.38, 0.44, 0.48);
const BORDER_LIGHT = rgb(0.84, 0.87, 0.86);
const BG_SOFT = rgb(0.96, 0.98, 0.97);

export async function generateExecutiveReportPdf(
  data: ExecutiveReportPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 42;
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

  drawCentered(
    "ACADEMIC & FINANCIAL EXECUTIVE REPORT",
    y,
    12,
    fontBold,
    HIPE_GREEN
  );
  y -= 14;
  drawCentered(`Generated: ${data.generatedAt}`, y, 8.5, fontRegular, TEXT_MUTED);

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

  y -= 24;

  // KPI summary box
  page.drawRectangle({
    x: margin,
    y: y - 62,
    width: width - margin * 2,
    height: 62,
    color: BG_SOFT,
    borderColor: BORDER_LIGHT,
    borderWidth: 0.8,
  });

  const drawStat = (x: number, sy: number, label: string, val: string) => {
    page.drawText(label, { x, y: sy, size: 8.5, font: fontRegular, color: TEXT_MUTED });
    page.drawText(val, { x, y: sy - 14, size: 11, font: fontBold, color: HIPE_GREEN });
  };

  drawStat(margin + 12, y - 18, "Overall Pass Rate", `${data.passRate}%`);
  drawStat(margin + 135, y - 18, "Total Billed", data.totalBilled);
  drawStat(
    margin + 275,
    y - 18,
    `Collections (${data.verifiedPaymentsCount})`,
    data.totalCollected
  );
  drawStat(margin + 410, y - 18, "Outstanding Arrears", data.outstandingArrears);

  y -= 86;

  // Programmes Table Header
  page.drawRectangle({
    x: margin,
    y: y - 20,
    width: width - margin * 2,
    height: 20,
    color: HIPE_GREEN,
  });
  page.drawText("ENROLLMENT & COURSES BY ACADEMIC PROGRAMME", {
    x: margin + 8,
    y: y - 14,
    size: 9.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  y -= 34;

  const cols = {
    prog: margin + 4,
    dept: margin + 215,
    stu: margin + 390,
    crs: margin + 460,
  };
  page.drawText("Programme", { x: cols.prog, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
  page.drawText("Faculty / Department", { x: cols.dept, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
  page.drawText("Students", { x: cols.stu, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
  page.drawText("Courses", { x: cols.crs, y, size: 8.5, font: fontBold, color: TEXT_MUTED });

  y -= 6;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 0.8,
    color: BORDER_LIGHT,
  });
  y -= 14;

  for (const p of data.programmes) {
    if (y < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = height - margin;
    }
    page.drawText(p.name.slice(0, 34), { x: cols.prog, y, size: 9, font: fontBold, color: TEXT_DARK });
    page.drawText(`${p.facultyCode} - ${p.departmentName}`.slice(0, 28), {
      x: cols.dept,
      y,
      size: 9,
      font: fontRegular,
      color: TEXT_MUTED,
    });
    page.drawText(String(p.studentsCount), { x: cols.stu, y, size: 9, font: fontRegular, color: TEXT_DARK });
    page.drawText(String(p.coursesCount), { x: cols.crs, y, size: 9, font: fontRegular, color: TEXT_DARK });

    y -= 5;
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.4,
      color: BORDER_LIGHT,
    });
    y -= 13;
  }

  page.drawText(
    `${data.universityName} — Official Institutional Report`,
    { x: margin, y: 30, size: 8.5, font: fontRegular, color: TEXT_MUTED }
  );

  return pdfDoc.save();
}
