import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { embedHipeLogo } from "./hipeLogo";

export interface TranscriptPdfData {
  universityName: string;
  studentName: string;
  matricule: string;
  programme: string;
  department: string;
  faculty: string;
  level: string;
  cgpa: number;
  totalCreditsEarned: number;
  verificationCode: string;
  generatedAt: string;
  semesters: {
    name: string;
    semesterGpa: number;
    courses: {
      code: string;
      title: string;
      creditUnits: number;
      totalScore: number;
      letterGrade: string;
      gradePoint: number;
      isCarryover: boolean;
    }[];
  }[];
}

const HIPE_GREEN = rgb(0.075, 0.275, 0.169); // #13462B
const HIPE_GOLD = rgb(0.957, 0.655, 0.114); // #F4A71D
const TEXT_DARK = rgb(0.08, 0.11, 0.14);
const TEXT_MUTED = rgb(0.38, 0.44, 0.48);
const BORDER_LIGHT = rgb(0.84, 0.87, 0.86);
const BG_SOFT = rgb(0.96, 0.98, 0.97);

export async function generateTranscriptPdf(
  data: TranscriptPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4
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

  drawCentered("OFFICIAL ACADEMIC TRANSCRIPT", y, 12, fontBold, HIPE_GREEN);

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

  // Student info box
  y -= 18;
  page.drawRectangle({
    x: margin,
    y: y - 64,
    width: width - margin * 2,
    height: 64,
    color: BG_SOFT,
    borderColor: BORDER_LIGHT,
    borderWidth: 0.8,
  });

  const leftCol = margin + 12;
  const rightCol = width / 2 + 10;

  const drawField = (x: number, fy: number, label: string, val: string) => {
    page.drawText(`${label}: `, { x, y: fy, size: 9, font: fontBold, color: TEXT_DARK });
    const lw = fontBold.widthOfTextAtSize(`${label}: `, 9);
    page.drawText(val.slice(0, 40), {
      x: x + lw,
      y: fy,
      size: 9,
      font: fontRegular,
      color: TEXT_DARK,
    });
  };

  drawField(leftCol, y - 18, "Student Name", data.studentName);
  drawField(leftCol, y - 34, "Matriculation No", data.matricule);
  drawField(leftCol, y - 50, "Current Level", data.level);

  drawField(rightCol, y - 18, "Faculty", data.faculty);
  drawField(rightCol, y - 34, "Department", data.department);
  drawField(rightCol, y - 50, "Programme", data.programme);

  y -= 84;

  const ensureSpace = (needed: number) => {
    if (y - needed < 70) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = height - margin;
    }
  };

  if (data.semesters.length === 0) {
    page.drawText(
      "No published semester examination results are currently recorded for this student.",
      { x: margin, y, size: 10, font: fontRegular, color: TEXT_MUTED }
    );
    y -= 28;
  } else {
    for (const sem of data.semesters) {
      ensureSpace(60);
      page.drawRectangle({
        x: margin,
        y: y - 20,
        width: width - margin * 2,
        height: 20,
        color: HIPE_GREEN,
      });
      page.drawText(
        `${sem.name}   —   Semester GPA: ${sem.semesterGpa.toFixed(2)} / 4.00`,
        {
          x: margin + 8,
          y: y - 14,
          size: 9.5,
          font: fontBold,
          color: rgb(1, 1, 1),
        }
      );
      y -= 34;

      // Column headers
      const cols = {
        code: margin + 4,
        title: margin + 68,
        cr: margin + 305,
        score: margin + 350,
        grade: margin + 420,
        gp: margin + 470,
      };
      page.drawText("Code", { x: cols.code, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
      page.drawText("Course Title", { x: cols.title, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
      page.drawText("Cr", { x: cols.cr, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
      page.drawText("Score /100", { x: cols.score, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
      page.drawText("Grade", { x: cols.grade, y, size: 8.5, font: fontBold, color: TEXT_MUTED });
      page.drawText("GP", { x: cols.gp, y, size: 8.5, font: fontBold, color: TEXT_MUTED });

      y -= 6;
      page.drawLine({
        start: { x: margin, y },
        end: { x: width - margin, y },
        thickness: 0.8,
        color: BORDER_LIGHT,
      });
      y -= 14;

      for (const c of sem.courses) {
        ensureSpace(20);
        const title = `${c.title}${c.isCarryover ? " (Repeat)" : ""}`.slice(0, 44);
        page.drawText(c.code, { x: cols.code, y, size: 9, font: fontBold, color: TEXT_DARK });
        page.drawText(title, { x: cols.title, y, size: 9, font: fontRegular, color: TEXT_DARK });
        page.drawText(String(c.creditUnits), { x: cols.cr, y, size: 9, font: fontRegular, color: TEXT_DARK });
        page.drawText(c.totalScore.toFixed(2), { x: cols.score, y, size: 9, font: fontRegular, color: TEXT_DARK });
        page.drawText(c.letterGrade, { x: cols.grade, y, size: 9, font: fontBold, color: HIPE_GREEN });
        page.drawText(c.gradePoint.toFixed(2), { x: cols.gp, y, size: 9, font: fontRegular, color: TEXT_DARK });

        y -= 5;
        page.drawLine({
          start: { x: margin, y },
          end: { x: width - margin, y },
          thickness: 0.4,
          color: BORDER_LIGHT,
        });
        y -= 13;
      }
      y -= 10;
    }
  }

  // Summary box
  ensureSpace(56);
  page.drawRectangle({
    x: margin,
    y: y - 34,
    width: width - margin * 2,
    height: 34,
    color: BG_SOFT,
    borderColor: HIPE_GREEN,
    borderWidth: 1.2,
  });
  page.drawText(`Cumulative GPA (CGPA): ${data.cgpa.toFixed(2)} / 4.00`, {
    x: margin + 12,
    y: y - 21,
    size: 10.5,
    font: fontBold,
    color: HIPE_GREEN,
  });
  page.drawText(`Total Credits Earned: ${data.totalCreditsEarned}`, {
    x: width - margin - 165,
    y: y - 21,
    size: 10.5,
    font: fontBold,
    color: TEXT_DARK,
  });

  // Footer
  page.drawLine({
    start: { x: margin, y: 44 },
    end: { x: width - margin, y: 44 },
    thickness: 0.6,
    color: BORDER_LIGHT,
  });
  page.drawText(`Verification Code: ${data.verificationCode}`, {
    x: margin,
    y: 30,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });
  page.drawText(`Generated: ${data.generatedAt}`, {
    x: width - margin - 110,
    y: 30,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  return pdfDoc.save();
}
