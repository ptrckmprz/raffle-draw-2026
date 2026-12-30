import "server-only";

import PDFDocument from "pdfkit";

import type { RaffleEntry } from "@/types/entry";
import { TICKET_STUB_LABELS } from "@/utils/ticket-stubs";

const MM_TO_PT = 72 / 25.4;

const PAGE_WIDTH_MM = 78;
const PAGE_HEIGHT_MM = 160;
const PAGE_WIDTH = mmToPt(PAGE_WIDTH_MM);
const PAGE_HEIGHT = mmToPt(PAGE_HEIGHT_MM);

const BLACK = "#000000";
const PAPER = "#ffffff";

const CAP_HEIGHT_RATIO = 0.718;

const CENTER_X_MM = PAGE_WIDTH_MM / 2;
const CONTENT_LEFT_MM = 7;
const CONTENT_RIGHT_MM = 71;
const VALUE_COLUMN_WIDTH_MM = CONTENT_RIGHT_MM - 27;

const OUTER_FRAME_INSET_MM = 2.2;
const INNER_FRAME_INSET_MM = 3.4;

const STUB_TOP_MM = 112.6;
const STUB_BOTTOM_MM = 156.6;
const STUB_HEIGHT_MM =
  (STUB_BOTTOM_MM - STUB_TOP_MM) / TICKET_STUB_LABELS.length;

const DETAIL_ROWS = [
  { label: "EMPLOYEE ID", valueIndex: "employeeId" },
  { label: "DEPARTMENT", valueIndex: "department" },
  { label: "POSITION", valueIndex: "position" },
] as const;
const DETAIL_ROW_TOPS_MM = [95.1, 99.9, 104.7];
const DETAIL_LABEL_SIZE = 6.2;
const DETAIL_VALUE_SIZE = 7.2;

function mmToPt(mm: number): number {
  return mm * MM_TO_PT;
}

function ptToMm(pt: number): number {
  return pt / MM_TO_PT;
}

function fitNumberSize(
  text: string,
  maxWidthMm: number,
  maxSize: number,
  characterSpacing = 0.5,
): number {
  const maxWidthPt = mmToPt(maxWidthMm);
  const tracking = characterSpacing * Math.max(text.length - 1, 0);
  const size = Math.floor(
    (maxWidthPt - tracking) / (0.556 * text.length),
  );

  return Math.max(12, Math.min(maxSize, size));
}

function capTopForCenter(centerMm: number, fontSizePt: number): number {
  return centerMm - (CAP_HEIGHT_RATIO * fontSizePt) / MM_TO_PT / 2;
}

export async function buildTicketPdf(entry: RaffleEntry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [PAGE_WIDTH, PAGE_HEIGHT],
      margin: 0,
    });

    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    const centeredText = (
      text: string,
      capTopMm: number,
      fontSize: number,
      characterSpacing = 0,
    ) => {
      doc
        .font("Helvetica-Bold")
        .fontSize(fontSize)
        .fillColor(BLACK)
        .text(text, 0, mmToPt(capTopMm), {
          width: PAGE_WIDTH,
          align: "center",
          characterSpacing,
        });
    };

    const centeredCapsAt = (
      text: string,
      centerMm: number,
      fontSize: number,
      characterSpacing = 0,
    ) => {
      centeredText(
        text,
        capTopForCenter(centerMm, fontSize),
        fontSize,
        characterSpacing,
      );
    };

    const line = (
      x1Mm: number,
      y1Mm: number,
      x2Mm: number,
      y2Mm: number,
      lineWidth = 0.7,
    ) => {
      doc
        .save()
        .lineWidth(lineWidth)
        .strokeColor(BLACK)
        .moveTo(mmToPt(x1Mm), mmToPt(y1Mm))
        .lineTo(mmToPt(x2Mm), mmToPt(y2Mm))
        .stroke()
        .restore();
    };

    const dashedLine = (x1Mm: number, x2Mm: number, yMm: number) => {
      doc
        .save()
        .lineWidth(0.65)
        .dash(2.4, { space: 2 })
        .strokeColor(BLACK)
        .moveTo(mmToPt(x1Mm), mmToPt(yMm))
        .lineTo(mmToPt(x2Mm), mmToPt(yMm))
        .stroke()
        .undash()
        .restore();
    };

    const diamond = (
      cxMm: number,
      cyMm: number,
      radiusMm: number,
      color = BLACK,
    ) => {
      const cx = mmToPt(cxMm);
      const cy = mmToPt(cyMm);
      const r = mmToPt(radiusMm);

      doc
        .moveTo(cx, cy - r)
        .lineTo(cx + r, cy)
        .lineTo(cx, cy + r)
        .lineTo(cx - r, cy)
        .closePath()
        .fill(color);
    };

    const sparkle = (cxMm: number, cyMm: number, radiusMm: number) => {
      const cx = mmToPt(cxMm);
      const cy = mmToPt(cyMm);
      const r = mmToPt(radiusMm);
      const k = r * 0.22;

      doc
        .moveTo(cx, cy - r)
        .quadraticCurveTo(cx + k, cy - k, cx + r, cy)
        .quadraticCurveTo(cx + k, cy + k, cx, cy + r)
        .quadraticCurveTo(cx - k, cy + k, cx - r, cy)
        .quadraticCurveTo(cx - k, cy - k, cx, cy - r)
        .fill(BLACK);
    };

    const whiteDisc = (cxMm: number, cyMm: number, radiusMm: number) => {
      doc
        .circle(mmToPt(cxMm), mmToPt(cyMm), mmToPt(radiusMm))
        .fill(PAPER);
    };

    const fitWidth = (text: string, maxWidthPt: number): string => {
      const value = text.trim() || "—";

      if (doc.widthOfString(value) <= maxWidthPt) {
        return value;
      }

      let cut = value;

      while (cut.length > 1 && doc.widthOfString(`${cut}…`) > maxWidthPt) {
        cut = cut.slice(0, -1);
      }

      return `${cut.trimEnd()}…`;
    };

    doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill(PAPER);

    doc
      .save()
      .lineWidth(2.1)
      .strokeColor(BLACK)
      .rect(
        mmToPt(OUTER_FRAME_INSET_MM),
        mmToPt(OUTER_FRAME_INSET_MM),
        mmToPt(PAGE_WIDTH_MM - OUTER_FRAME_INSET_MM * 2),
        mmToPt(PAGE_HEIGHT_MM - OUTER_FRAME_INSET_MM * 2),
      )
      .stroke()
      .lineWidth(0.55)
      .rect(
        mmToPt(INNER_FRAME_INSET_MM),
        mmToPt(INNER_FRAME_INSET_MM),
        mmToPt(PAGE_WIDTH_MM - INNER_FRAME_INSET_MM * 2),
        mmToPt(PAGE_HEIGHT_MM - INNER_FRAME_INSET_MM * 2),
      )
      .stroke()
      .restore();

    for (const [x, y] of [
      [5, 5],
      [73, 5],
      [5, 155],
      [73, 155],
    ] as const) {
      diamond(x, y, 0.75);
    }

    centeredText("CASINO PLUS", 5.6, 8, 3);

    line(9, 9.85, 34.8, 9.85);
    line(43.2, 9.85, 69, 9.85);
    diamond(CENTER_X_MM, 9.85, 1.15);
    diamond(7.2, 9.85, 0.55);
    diamond(70.8, 9.85, 0.55);

    centeredText("RAFFLE DRAW 2026", 10.95, 6.5, 2);

    centeredText("RAFFLE NUMBER", 15.9, 6.5, 2.3);

    const primaryNumber = `#${entry.raffleNo}`;
    const primaryNumberSize = fitNumberSize(primaryNumber, 46, 36);

    sparkle(11.5, 25.2, 2.7);
    sparkle(66.5, 25.2, 2.7);
    diamond(7.3, 25.2, 0.85);
    diamond(70.7, 25.2, 0.85);

    centeredText(
      primaryNumber,
      capTopForCenter(25.2, primaryNumberSize),
      primaryNumberSize,
      0.5,
    );

    line(INNER_FRAME_INSET_MM, 38.8, CENTER_X_MM - 3.8, 38.8, 0.8);
    line(CENTER_X_MM + 3.8, 38.8, PAGE_WIDTH_MM - INNER_FRAME_INSET_MM, 38.8, 0.8);
    diamond(CENTER_X_MM, 38.8, 1.15);
    diamond(6.2, 38.8, 0.55);
    diamond(71.8, 38.8, 0.55);

    const medallion = {
      x: 18,
      y: 43.2,
      width: 42,
      height: 31.6,
      radius: 3.8,
      inset: 1.7,
      centerX: CENTER_X_MM,
      centerY: 59,
    };

    doc
      .save()
      .lineWidth(1.6)
      .strokeColor(BLACK)
      .roundedRect(
        mmToPt(medallion.x),
        mmToPt(medallion.y),
        mmToPt(medallion.width),
        mmToPt(medallion.height),
        mmToPt(medallion.radius),
      )
      .stroke()
      .lineWidth(0.5)
      .roundedRect(
        mmToPt(medallion.x + medallion.inset),
        mmToPt(medallion.y + medallion.inset),
        mmToPt(medallion.width - medallion.inset * 2),
        mmToPt(medallion.height - medallion.inset * 2),
        mmToPt(medallion.radius - 1.2),
      )
      .stroke()
      .restore();

    const medallionRight = medallion.x + medallion.width;
    const medallionBottom = medallion.y + medallion.height;

    whiteDisc(medallion.centerX, medallion.y, 1.9);
    diamond(medallion.centerX, medallion.y, 1.15);
    whiteDisc(medallion.centerX, medallionBottom, 1.9);
    diamond(medallion.centerX, medallionBottom, 1.15);
    whiteDisc(medallion.x, medallion.centerY, 1.9);
    diamond(medallion.x, medallion.centerY, 1.15);
    whiteDisc(medallionRight, medallion.centerY, 1.9);
    diamond(medallionRight, medallion.centerY, 1.15);

    const employeeNumber = entry.raffleNo;
    const employeeNumberSize = fitNumberSize(`#${employeeNumber}`, 33, 32);

    centeredText(
      `#${employeeNumber}`,
      capTopForCenter(medallion.centerY, employeeNumberSize),
      employeeNumberSize,
      0.5,
    );

    diamond(35, 79.2, 0.65);
    diamond(CENTER_X_MM, 79.2, 1);
    diamond(43, 79.2, 0.65);

    line(
      INNER_FRAME_INSET_MM,
      84.3,
      PAGE_WIDTH_MM - INNER_FRAME_INSET_MM,
      84.3,
      0.7,
    );
    line(
      INNER_FRAME_INSET_MM,
      84.95,
      PAGE_WIDTH_MM - INNER_FRAME_INSET_MM,
      84.95,
      0.35,
    );

    const rawName = (entry.fullName || "—").toUpperCase();
    let nameSize = 11.5;
    doc.font("Helvetica-Bold").fontSize(nameSize);

    while (
      nameSize > 7 &&
      doc.fontSize(nameSize).widthOfString(rawName) > mmToPt(64)
    ) {
      nameSize -= 0.5;
    }

    const name = fitWidth(rawName, mmToPt(64));

    centeredText(name, capTopForCenter(88.9, nameSize), nameSize, 0.4);

    DETAIL_ROWS.forEach((row, index) => {
      const top = DETAIL_ROW_TOPS_MM[index];
      const rawValue = entry[row.valueIndex].trim() || "—";
      const labelCapHeight = (CAP_HEIGHT_RATIO * DETAIL_LABEL_SIZE) / MM_TO_PT;
      const valueCapHeight = (CAP_HEIGHT_RATIO * DETAIL_VALUE_SIZE) / MM_TO_PT;

      doc
        .font("Helvetica-Bold")
        .fontSize(DETAIL_LABEL_SIZE)
        .fillColor(BLACK)
        .text(
          row.label,
          mmToPt(CONTENT_LEFT_MM),
          mmToPt(top + valueCapHeight - labelCapHeight),
          { characterSpacing: 1.1, lineBreak: false },
        );

      doc.font("Helvetica-Bold").fontSize(DETAIL_VALUE_SIZE);
      const value = fitWidth(rawValue, mmToPt(VALUE_COLUMN_WIDTH_MM));

      doc
        .fillColor(BLACK)
        .text(
          value,
          mmToPt(CONTENT_LEFT_MM),
          mmToPt(top),
          {
            width: mmToPt(CONTENT_RIGHT_MM - CONTENT_LEFT_MM),
            align: "right",
            lineBreak: false,
          },
        );

      line(CONTENT_LEFT_MM, top + 3.9, CONTENT_RIGHT_MM, top + 3.9, 0.35);
    });

    TICKET_STUB_LABELS.forEach((label, index) => {
      const top = STUB_TOP_MM + index * STUB_HEIGHT_MM;
      const centerY = top + STUB_HEIGHT_MM / 2;

      whiteDisc(OUTER_FRAME_INSET_MM, top, 1.9);
      whiteDisc(PAGE_WIDTH_MM - OUTER_FRAME_INSET_MM, top, 1.9);
      dashedLine(4.7, PAGE_WIDTH_MM - 4.7, top);

      const labelSize = 8;
      const labelSpacing = 1.7;
      doc.font("Helvetica-Bold").fontSize(labelSize);
      const labelWidthMm = ptToMm(
        doc.widthOfString(label, { characterSpacing: labelSpacing }),
      );
      const starOffset = labelWidthMm / 2 + 3;

      centeredCapsAt(label, centerY, labelSize, labelSpacing);
      diamond(CENTER_X_MM - starOffset, centerY, 0.75);
      diamond(CENTER_X_MM + starOffset, centerY, 0.75);
    });

    doc.end();
  });
}
