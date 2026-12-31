import type { RaffleEntryDetail } from "@/types/entry";
import {
  buildTicketLayout,
  fitText,
  TICKET_HEIGHT_MM,
  TICKET_WIDTH_MM,
  type TicketOp,
} from "@/utils/ticket-layout";

const PT_TO_MM = 25.4 / 72;

// Approximate Helvetica Bold width, since SVG cannot measure on the server
function measure(text: string, size: number, spacing: number): number {
  const em = [...text].reduce(
    (sum, c) => sum + (/[0-9#]/.test(c) ? 0.556 : /[ .,I]/.test(c) ? 0.3 : 0.69),
    0,
  );
  return (em * size + spacing * Math.max(text.length - 1, 0)) * PT_TO_MM;
}

// The viewBox is in mm, so pt values are converted
function renderOp(op: TicketOp, key: number) {
  if (op.type === "rotated") {
    return (
      <g key={key} transform={`translate(${op.x} ${op.y}) rotate(90)`}>
        {op.ops.map(renderOp)}
      </g>
    );
  }

  if (op.type === "line") {
    return (
      <line
        key={key}
        x1={op.x1}
        y1={op.y1}
        x2={op.x2}
        y2={op.y2}
        stroke="#000000"
        strokeWidth={op.width * PT_TO_MM}
        strokeDasharray={op.dashed ? `${3 * PT_TO_MM} ${2.5 * PT_TO_MM}` : undefined}
      />
    );
  }

  if (op.type === "rect") {
    return (
      <rect
        key={key}
        x={op.x}
        y={op.y}
        width={op.w}
        height={op.h}
        fill={op.fill ? "#000000" : "none"}
        stroke={op.fill ? "none" : "#000000"}
        strokeWidth={(op.width ?? 1) * PT_TO_MM}
      />
    );
  }

  if (op.type === "diamond") {
    const { x, y, r } = op;
    return (
      <path key={key} d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} />
    );
  }

  const { text, size } = fitText(op, measure);
  const spacing = (op.spacing ?? 0) * PT_TO_MM;
  const anchor = op.anchor ?? "middle";
  // SVG adds spacing after the last letter too, so correct for it
  const shift = anchor === "middle" ? spacing / 2 : anchor === "end" ? spacing : 0;

  return (
    <text
      key={key}
      x={op.x + shift}
      y={op.y}
      fill={op.inverted ? "#ffffff" : "#000000"}
      fontFamily="Helvetica, Arial, sans-serif"
      fontWeight={700}
      fontSize={size * PT_TO_MM}
      letterSpacing={spacing}
      textAnchor={anchor}
    >
      {text}
    </text>
  );
}

export function TicketPaper({ entry }: { entry: RaffleEntryDetail }) {
  return (
    <article
      className="ticket-paper shadow-[var(--primitive-shadow-overlay)]"
      style={{ aspectRatio: `${TICKET_WIDTH_MM} / ${TICKET_HEIGHT_MM}`, height: "auto" }}
      aria-label={`Raffle ticket ${entry.raffleNo} for ${entry.fullName}`}
    >
      <svg
        viewBox={`0 0 ${TICKET_WIDTH_MM} ${TICKET_HEIGHT_MM}`}
        className="block h-full w-full"
        aria-hidden="true"
      >
        <rect width={TICKET_WIDTH_MM} height={TICKET_HEIGHT_MM} fill="#ffffff" />
        {buildTicketLayout(entry).map(renderOp)}
      </svg>
    </article>
  );
}