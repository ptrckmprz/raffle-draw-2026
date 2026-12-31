import "server-only";

import PDFDocument from "pdfkit";

import type { RaffleEntry } from "@/types/entry";
import {
  buildTicketLayout,
  fitText,
  TICKET_HEIGHT_MM,
  TICKET_WIDTH_MM,
  type TicketOp,
} from "@/utils/ticket-layout";

const mm = (value: number) => (value * 72) / 25.4;

function draw(doc: PDFKit.PDFDocument, op: TicketOp) {
  doc.save();

  if (op.type === "rotated") {
    doc.translate(mm(op.x), mm(op.y)).rotate(90);
    op.ops.forEach((child) => draw(doc, child));
  } else if (op.type === "line") {
    if (op.dashed) doc.dash(3, { space: 2.5 });
    doc
      .lineWidth(op.width)
      .moveTo(mm(op.x1), mm(op.y1))
      .lineTo(mm(op.x2), mm(op.y2))
      .stroke("#000000");
  } else if (op.type === "rect") {
    doc.rect(mm(op.x), mm(op.y), mm(op.w), mm(op.h));
    if (op.fill) doc.fill("#000000");
    else doc.lineWidth(op.width ?? 1).stroke("#000000");
  } else if (op.type === "diamond") {
    doc
      .polygon(
        [mm(op.x), mm(op.y - op.r)],
        [mm(op.x + op.r), mm(op.y)],
        [mm(op.x), mm(op.y + op.r)],
        [mm(op.x - op.r), mm(op.y)],
      )
      .fill("#000000");
  } else {
    const characterSpacing = op.spacing ?? 0;
    doc.font("Helvetica-Bold");

    const { text, size } = fitText(op, (value, fontSize, spacing) => {
      const width = doc.fontSize(fontSize).widthOfString(value, { characterSpacing: spacing });
      return (width * 25.4) / 72;
    });

    const width = doc.fontSize(size).widthOfString(text, { characterSpacing });
    const offset =
      op.anchor === "start" ? 0 : op.anchor === "end" ? width : width / 2;

    doc
      .fillColor(op.inverted ? "#ffffff" : "#000000")
      .text(text, mm(op.x) - offset, mm(op.y), {
        baseline: "alphabetic",
        characterSpacing,
        lineBreak: false,
      });
  }

  doc.restore();
}

export async function buildTicketPdf(entry: RaffleEntry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [mm(TICKET_WIDTH_MM), mm(TICKET_HEIGHT_MM)],
      margin: 0,
    });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    buildTicketLayout(entry).forEach((op) => draw(doc, op));
    doc.end();
  });
}