import "server-only";

import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

import type { PrintableRaffleEntry } from "@/types/entry";
import { formatDateTime } from "@/utils/format-date";

const MM_TO_PT = 72 / 25.4;

// Long vertical receipt: 78 mm wide roll, 160 mm long.
const PAGE_WIDTH = mmToPt(78);
const PAGE_HEIGHT = mmToPt(160);
const MARGIN = mmToPt(4);
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function mmToPt(mm: number): number {
  return mm * MM_TO_PT;
}

function decodeDataUrl(dataUrl: string): Buffer {
  const commaIndex = dataUrl.indexOf(",");

  if (commaIndex === -1) {
    throw new Error("The ticket QR code is not a valid data URL.");
  }

  return Buffer.from(dataUrl.slice(commaIndex + 1), "base64");
}

/**
 * Builds the 78 × 160 mm thermal ticket PDF that is sent to the Windows
 * printer. Layout matches the on-screen ticket preview.
 */
export async function buildTicketPdf(
  entry: PrintableRaffleEntry,
): Promise<Buffer> {
  const logoPath = path.join(process.cwd(), "public", "cp_logo.png");
  const qrCode = decodeDataUrl(entry.qrCodeDataUrl);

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

    const centeredText = (text: string, y: number, fontSize: number) => {
      doc
        .font("Helvetica-Bold")
        .fontSize(fontSize)
        .fillColor("#000000")
        .text(text, MARGIN, y, {
          width: CONTENT_WIDTH,
          align: "center",
        });
    };

    const dashedLine = (y: number) => {
      doc
        .save()
        .lineWidth(1)
        .dash(3, { space: 2 })
        .moveTo(MARGIN, y)
        .lineTo(PAGE_WIDTH - MARGIN, y)
        .stroke()
        .undash()
        .restore();
    };

    if (fs.existsSync(logoPath)) {
      const logoWidth = mmToPt(22);
      const logoHeight = mmToPt(7);

      doc.image(logoPath, PAGE_WIDTH - MARGIN - logoWidth, mmToPt(5), {
        fit: [logoWidth, logoHeight],
      });
    }

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#000000")
      .text("RAFFLE ENTRY", MARGIN, mmToPt(7), {
        width: CONTENT_WIDTH,
        align: "left",
      });

    centeredText(`#${entry.raffleNo}`, mmToPt(16), 38);

    dashedLine(mmToPt(32));

    const qrSize = mmToPt(42);
    const qrX = (PAGE_WIDTH - qrSize) / 2;
    const qrY = mmToPt(35);

    doc
      .save()
      .lineWidth(1)
      .dash(2, { space: 2 })
      .rect(
        qrX - mmToPt(1),
        qrY - mmToPt(1),
        qrSize + mmToPt(2),
        qrSize + mmToPt(2),
      )
      .stroke()
      .undash()
      .restore();

    doc.image(qrCode, qrX, qrY, {
      width: qrSize,
      height: qrSize,
    });

    dashedLine(mmToPt(83));

    centeredText(entry.fullName.toUpperCase(), mmToPt(88), 10);
    centeredText(`EMPLOYEE ID: ${entry.employeeId}`, mmToPt(102), 9);
    centeredText(`DEPARTMENT: ${entry.department || "—"}`, mmToPt(112), 9);
    centeredText(`POSITION: ${entry.position || "—"}`, mmToPt(122), 9);

    dashedLine(mmToPt(138));

    centeredText(formatDateTime(entry.createdAt), mmToPt(143), 8);
    centeredText("GOOD LUCK!", mmToPt(152), 11);

    doc.end();
  });
}
