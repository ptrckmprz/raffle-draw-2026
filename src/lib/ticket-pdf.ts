import "server-only";

import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

import type { PrintableRaffleEntry } from "@/types/entry";
import { TICKET_STUB_LABELS } from "@/utils/ticket-stubs";

const MM_TO_PT = 72 / 25.4;

// Long vertical receipt: 78 mm wide roll, 160 mm long.
const PAGE_WIDTH = mmToPt(78);
const PAGE_HEIGHT = mmToPt(160);
const MARGIN = mmToPt(4);
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const QR_SIZE_MM = 28;
const QR_TOP_MM = 33;
const STUB_TOP_MM = 102;
const STUB_HEIGHT_MM = 18;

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

    centeredText(`#${entry.raffleNo}`, mmToPt(14), 34);

    dashedLine(mmToPt(30));

    const qrSize = mmToPt(QR_SIZE_MM);
    const qrX = (PAGE_WIDTH - qrSize) / 2;
    const qrY = mmToPt(QR_TOP_MM);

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

    dashedLine(mmToPt(64));

    centeredText(entry.fullName.toUpperCase(), mmToPt(66), 10);
    centeredText(`EMPLOYEE ID: ${entry.employeeId}`, mmToPt(77), 9);
    centeredText(`DEPARTMENT: ${entry.department || "—"}`, mmToPt(86), 9);
    centeredText(`POSITION: ${entry.position || "—"}`, mmToPt(95), 9);

    dashedLine(mmToPt(STUB_TOP_MM));

    TICKET_STUB_LABELS.forEach((label, index) => {
      const stubTop = STUB_TOP_MM + index * STUB_HEIGHT_MM;

      if (index > 0) {
        dashedLine(mmToPt(stubTop));
      }

      centeredText(label, mmToPt(stubTop + 7), 10);
    });

    dashedLine(
      mmToPt(STUB_TOP_MM + TICKET_STUB_LABELS.length * STUB_HEIGHT_MM),
    );

    doc.end();
  });
}
