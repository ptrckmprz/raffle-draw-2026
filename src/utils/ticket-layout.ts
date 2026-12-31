import type { RaffleEntry } from "@/types/entry";

/** Single source of truth for the PDF and the on-screen preview.
 *  Positions are in mm, font sizes and line widths in pt. */
export const TICKET_WIDTH_MM = 78;

const EDGE = 3; // thermal heads cannot print to the very edge
const WIDTH = TICKET_WIDTH_MM - EDGE * 2;
const MID = TICKET_WIDTH_MM / 2;

const ENTRANCE_END = 41; // portrait section
const HOLDER_LENGTH = 84; // landscape section, measured along the roll
const HOLDER_END = ENTRANCE_END + HOLDER_LENGTH;
const STUB_HEIGHT = 16;
const TAIL = 3; // blank paper so the cutter clears the last stub
const STUB_LABELS = ["FIRST STUB", "SECOND STUB", "THIRD STUB"];

export const TICKET_HEIGHT_MM =
  HOLDER_END + STUB_HEIGHT * STUB_LABELS.length + TAIL;

export type TextOp = {
  type: "text";
  text: string;
  x: number;
  y: number; // baseline
  size: number;
  spacing?: number;
  anchor?: "start" | "middle" | "end";
  maxWidth?: number; // shrinks, then truncates
  inverted?: boolean;
};

export type TicketOp =
  | TextOp
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; width: number; dashed?: boolean }
  | { type: "rect"; x: number; y: number; w: number; h: number; width?: number; fill?: boolean }
  | { type: "diamond"; x: number; y: number; r: number }
  | { type: "rotated"; x: number; y: number; ops: TicketOp[] }; // 90° clockwise

export function fitText(
  op: TextOp,
  measure: (text: string, size: number, spacing: number) => number, // returns mm
): { text: string; size: number } {
  const spacing = op.spacing ?? 0;
  let { text, size } = op;
  if (!op.maxWidth) return { text, size };

  while (size > 8 && measure(text, size, spacing) > op.maxWidth) size -= 0.5;

  if (measure(text, size, spacing) > op.maxWidth) {
    while (text.length > 1 && measure(`${text}…`, size, spacing) > op.maxWidth) {
      text = text.slice(0, -1);
    }
    text = `${text.trimEnd()}…`;
  }

  return { text, size };
}

export function buildTicketLayout(entry: RaffleEntry): TicketOp[] {
  const number = `#${entry.raffleNo}`;
  const nameParts = (entry.fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const name = (
    nameParts.length <= 2
      ? nameParts.join(" ")
      : `${nameParts[0]} ${nameParts[nameParts.length - 1]}`
  ).toUpperCase() || "—";

  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    extra: Partial<TextOp> = {},
  ): TextOp => ({ type: "text", text: value, x, y, size, anchor: "middle", ...extra });

  const cut = (y: number): TicketOp => ({
    type: "line", x1: 0, y1: y, x2: TICKET_WIDTH_MM, y2: y, width: 0.9, dashed: true,
  });

  // Entrance section
  const ops: TicketOp[] = [
    text("CASINO PLUS", MID, 6.5, 17, { spacing: 2.5 }),
    text("RAFFLE DRAW 2026", MID, 11.5, 8.5, { spacing: 1.8 }),
    text("RAFFLE NUMBER", MID, 18, 7.5, { spacing: 1.8 }),
    text(number, MID, 29.5, 38, { maxWidth: 70 }),
    { type: "line", x1: 20, y1: 32, x2: 58, y2: 32, width: 0.8 },
    text(name, MID, 37, 11, { maxWidth: 70 }),
    cut(ENTRANCE_END),
  ];

  // Employee section, drawn sideways: u runs along the roll, v across it
  const length = HOLDER_LENGTH - 5;
  const across = WIDTH;
  const center = length / 2;
  const holder: TicketOp[] = [
    text("CASINO PLUS", 4, 7, 12, { anchor: "start", spacing: 1.5 }),
    text("RAFFLE DRAW 2026", length - 4, 6.8, 8, { anchor: "end", spacing: 1 }),
    { type: "line", x1: 4, y1: 10, x2: length - 4, y2: 10, width: 0.8 },
    text("RAFFLE NUMBER", center, 17, 7.5, { spacing: 1.8 }),
    text(number, center, 31, 40, { maxWidth: length - 16 }),
    { type: "diamond", x: 6, y: 25, r: 1.2 },
    { type: "diamond", x: length - 6, y: 25, r: 1.2 },
    { type: "line", x1: 4, y1: 36, x2: length - 4, y2: 36, width: 0.8 },
    text(name, center, 43.5, 14, { maxWidth: length - 8 }),
  ];

  [
    ["EMPLOYEE ID", entry.employeeId],
    ["DEPARTMENT", entry.department],
    ["POSITION", entry.position],
  ].forEach(([label, value], index) => {
    const y = 52 + index * 7.2;
    holder.push(
      text(label, 4, y, 7.5, { anchor: "start", spacing: 0.6 }),
      text(value?.trim() || "—", length - 4, y, 9.5, { anchor: "end", maxWidth: length - 30 }),
      { type: "line", x1: 4, y1: y + 2, x2: length - 4, y2: y + 2, width: 0.8 },
    );
  });

  ops.push({ type: "rotated", x: TICKET_WIDTH_MM - EDGE, y: ENTRANCE_END + 2.5, ops: holder });

  // Stubs
  STUB_LABELS.forEach((label, index) => {
    const top = HOLDER_END + index * STUB_HEIGHT;
    ops.push(
      cut(top),
      text(label, MID, top + STUB_HEIGHT / 2 + 2.5, 20, { spacing: 2, maxWidth: 70 }),
    );
  });

  // Closing cut line at the very end so the printer feeds past the third stub
  ops.push(cut(TICKET_HEIGHT_MM - EDGE));

  return ops;
}