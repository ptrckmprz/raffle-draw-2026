import type { RaffleEntryDetail } from "@/types/entry";
import { TICKET_STUB_LABELS } from "@/utils/ticket-stubs";

type TicketPaperProps = {
  entry: RaffleEntryDetail;
};

const MM_TO_PT = 72 / 25.4;
const PAGE_WIDTH_MM = 78;
const PAGE_HEIGHT_MM = 160;
const PAGE_WIDTH = PAGE_WIDTH_MM * MM_TO_PT;
const PAGE_HEIGHT = PAGE_HEIGHT_MM * MM_TO_PT;

const BLACK = "#000000";
const PAPER = "#ffffff";

const CAP_HEIGHT_RATIO = 0.718;

const CENTER_X_MM = PAGE_WIDTH_MM / 2;
const CONTENT_LEFT_MM = 7;
const CONTENT_RIGHT_MM = 71;
const OUTER_FRAME_INSET_MM = 2.2;
const INNER_FRAME_INSET_MM = 3.4;

const STUB_TOP_MM = 112.6;
const STUB_BOTTOM_MM = 156.6;
const STUB_HEIGHT_MM =
  (STUB_BOTTOM_MM - STUB_TOP_MM) / TICKET_STUB_LABELS.length;

const DETAIL_ROW_TOPS_MM = [95.1, 99.9, 104.7];
const DETAIL_LABEL_SIZE = 6.2;
const DETAIL_VALUE_SIZE = 7.2;

const mm = (value: number) => value * MM_TO_PT;
const round = (value: number) => Number(value.toFixed(3));

function capBaselineMm(capTopMm: number, fontSizePt: number): number {
  return capTopMm + (CAP_HEIGHT_RATIO * fontSizePt) / MM_TO_PT;
}

function centerBaselineMm(centerMm: number, fontSizePt: number): number {
  return centerMm + (CAP_HEIGHT_RATIO * fontSizePt) / MM_TO_PT / 2;
}

function fitNumberSize(
  text: string,
  maxWidthMm: number,
  maxSize: number,
  characterSpacing = 0.5,
): number {
  const maxWidthPt = mm(maxWidthMm);
  const tracking = characterSpacing * Math.max(text.length - 1, 0);
  const size = Math.floor(
    (maxWidthPt - tracking) / (0.556 * text.length),
  );

  return Math.max(12, Math.min(maxSize, size));
}

function Diamond({
  cx,
  cy,
  r,
  fill = BLACK,
}: {
  cx: number;
  cy: number;
  r: number;
  fill?: string;
}) {
  const x = round(mm(cx));
  const y = round(mm(cy));
  const radius = round(mm(r));

  return (
    <path
      d={`M ${x} ${round(y - radius)} L ${round(x + radius)} ${y} L ${x} ${round(y + radius)} L ${round(x - radius)} ${y} Z`}
      fill={fill}
    />
  );
}

function Sparkle({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const x = round(mm(cx));
  const y = round(mm(cy));
  const radius = round(mm(r));
  const k = round(radius * 0.22);

  return (
    <path
      d={[
        `M ${x} ${round(y - radius)}`,
        `Q ${round(x + k)} ${round(y - k)} ${round(x + radius)} ${y}`,
        `Q ${round(x + k)} ${round(y + k)} ${x} ${round(y + radius)}`,
        `Q ${round(x - k)} ${round(y + k)} ${round(x - radius)} ${y}`,
        `Q ${round(x - k)} ${round(y - k)} ${x} ${round(y - radius)}`,
        "Z",
      ].join(" ")}
      fill={BLACK}
    />
  );
}

type SvgTextProps = {
  children: string;
  xMm?: number;
  baselineMm: number;
  fontSize: number;
  letterSpacing?: number;
  anchor?: "start" | "middle" | "end";
};

function SvgText({
  children,
  xMm = CENTER_X_MM,
  baselineMm,
  fontSize,
  letterSpacing = 0,
  anchor = "middle",
}: SvgTextProps) {
  const shift = anchor === "middle" ? letterSpacing / 2 : 0;

  return (
    <text
      x={round(mm(xMm) + shift)}
      y={round(mm(baselineMm))}
      fill={BLACK}
      fontSize={fontSize}
      fontWeight={700}
      letterSpacing={letterSpacing}
      textAnchor={anchor}
      style={{ fontFamily: "var(--font-sans)" }}
    >
      {children}
    </text>
  );
}

function fitChars(value: string, maxChars: number): string {
  const text = value.trim() || "—";

  if (text.length <= maxChars) {
    return text;
  }

  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

export function TicketPaper({ entry }: TicketPaperProps) {
  const primaryNumber = `#${entry.raffleNo}`;
  const primaryNumberSize = fitNumberSize(primaryNumber, 46, 36);

  const employeeNumber = `#${entry.raffleNo}`;
  const employeeNumberSize = fitNumberSize(employeeNumber, 33, 32);

  const rawName = (entry.fullName || "—").toUpperCase();
  const nameSize = Math.max(
    7,
    Math.min(11.5, mm(64) / (Math.max(rawName.length, 1) * 0.66)),
  );
  const nameMaxChars = Math.ceil(mm(64) / (nameSize * 0.66));
  const name = fitChars(rawName, nameMaxChars);

  const medallion = { x: 18, y: 43.2, width: 42, height: 31.6 };
  const medallionRight = medallion.x + medallion.width;
  const medallionBottom = medallion.y + medallion.height;
  const medallionCenterY = 59;

  const detailRows = [
    { label: "EMPLOYEE ID", value: entry.employeeId },
    { label: "DEPARTMENT", value: entry.department },
    { label: "POSITION", value: entry.position },
  ];
  const detailValueMaxChars = Math.floor(
    mm(CONTENT_RIGHT_MM - 27) / (DETAIL_VALUE_SIZE * 0.62),
  );
  const detailBaselineOffsetMm =
    (CAP_HEIGHT_RATIO * DETAIL_VALUE_SIZE) / MM_TO_PT;

  return (
    <article
      className="ticket-paper shadow-[var(--primitive-shadow-overlay)]"
      aria-label={`Raffle ticket ${entry.raffleNo} for ${entry.fullName}`}
    >
      <svg
        viewBox={`0 0 ${round(PAGE_WIDTH)} ${round(PAGE_HEIGHT)}`}
        className="block h-full w-full"
        role="img"
        aria-hidden="true"
      >
        <rect width={PAGE_WIDTH} height={PAGE_HEIGHT} fill={PAPER} />

        <rect
          x={mm(OUTER_FRAME_INSET_MM)}
          y={mm(OUTER_FRAME_INSET_MM)}
          width={mm(PAGE_WIDTH_MM - OUTER_FRAME_INSET_MM * 2)}
          height={mm(PAGE_HEIGHT_MM - OUTER_FRAME_INSET_MM * 2)}
          fill="none"
          stroke={BLACK}
          strokeWidth={2.1}
        />
        <rect
          x={mm(INNER_FRAME_INSET_MM)}
          y={mm(INNER_FRAME_INSET_MM)}
          width={mm(PAGE_WIDTH_MM - INNER_FRAME_INSET_MM * 2)}
          height={mm(PAGE_HEIGHT_MM - INNER_FRAME_INSET_MM * 2)}
          fill="none"
          stroke={BLACK}
          strokeWidth={0.55}
        />

        {[
          [5, 5],
          [73, 5],
          [5, 155],
          [73, 155],
        ].map(([x, y]) => (
          <Diamond key={`${x}-${y}`} cx={x} cy={y} r={0.75} />
        ))}

        <SvgText
          baselineMm={capBaselineMm(5.6, 8)}
          fontSize={8}
          letterSpacing={3}
        >
          CASINO PLUS
        </SvgText>

        <g stroke={BLACK} strokeWidth={0.7}>
          <line x1={mm(9)} y1={mm(9.85)} x2={mm(34.8)} y2={mm(9.85)} />
          <line x1={mm(43.2)} y1={mm(9.85)} x2={mm(69)} y2={mm(9.85)} />
        </g>
        <Diamond cx={CENTER_X_MM} cy={9.85} r={1.15} />
        <Diamond cx={7.2} cy={9.85} r={0.55} />
        <Diamond cx={70.8} cy={9.85} r={0.55} />

        <SvgText
          baselineMm={capBaselineMm(10.95, 6.5)}
          fontSize={6.5}
          letterSpacing={2}
        >
          RAFFLE DRAW 2026
        </SvgText>

        <SvgText
          baselineMm={capBaselineMm(15.9, 6.5)}
          fontSize={6.5}
          letterSpacing={2.3}
        >
          RAFFLE NUMBER
        </SvgText>

        <Sparkle cx={11.5} cy={25.2} r={2.7} />
        <Sparkle cx={66.5} cy={25.2} r={2.7} />
        <Diamond cx={7.3} cy={25.2} r={0.85} />
        <Diamond cx={70.7} cy={25.2} r={0.85} />

        <SvgText
          baselineMm={centerBaselineMm(25.2, primaryNumberSize)}
          fontSize={primaryNumberSize}
          letterSpacing={0.5}
        >
          {primaryNumber}
        </SvgText>

        <g stroke={BLACK} strokeWidth={0.8}>
          <line
            x1={mm(INNER_FRAME_INSET_MM)}
            y1={mm(38.8)}
            x2={mm(CENTER_X_MM - 3.8)}
            y2={mm(38.8)}
          />
          <line
            x1={mm(CENTER_X_MM + 3.8)}
            y1={mm(38.8)}
            x2={mm(PAGE_WIDTH_MM - INNER_FRAME_INSET_MM)}
            y2={mm(38.8)}
          />
        </g>
        <Diamond cx={CENTER_X_MM} cy={38.8} r={1.15} />
        <Diamond cx={6.2} cy={38.8} r={0.55} />
        <Diamond cx={71.8} cy={38.8} r={0.55} />

        <rect
          x={mm(medallion.x)}
          y={mm(medallion.y)}
          width={mm(medallion.width)}
          height={mm(medallion.height)}
          rx={mm(3.8)}
          fill="none"
          stroke={BLACK}
          strokeWidth={1.6}
        />
        <rect
          x={mm(medallion.x + 1.7)}
          y={mm(medallion.y + 1.7)}
          width={mm(medallion.width - 3.4)}
          height={mm(medallion.height - 3.4)}
          rx={mm(2.6)}
          fill="none"
          stroke={BLACK}
          strokeWidth={0.5}
        />

        <circle
          cx={mm(CENTER_X_MM)}
          cy={mm(medallion.y)}
          r={mm(1.9)}
          fill={PAPER}
        />
        <Diamond cx={CENTER_X_MM} cy={medallion.y} r={1.15} />
        <circle
          cx={mm(CENTER_X_MM)}
          cy={mm(medallionBottom)}
          r={mm(1.9)}
          fill={PAPER}
        />
        <Diamond cx={CENTER_X_MM} cy={medallionBottom} r={1.15} />
        <circle
          cx={mm(medallion.x)}
          cy={mm(medallionCenterY)}
          r={mm(1.9)}
          fill={PAPER}
        />
        <Diamond cx={medallion.x} cy={medallionCenterY} r={1.15} />
        <circle
          cx={mm(medallionRight)}
          cy={mm(medallionCenterY)}
          r={mm(1.9)}
          fill={PAPER}
        />
        <Diamond cx={medallionRight} cy={medallionCenterY} r={1.15} />

        <SvgText
          baselineMm={centerBaselineMm(medallionCenterY, employeeNumberSize)}
          fontSize={employeeNumberSize}
          letterSpacing={0.5}
        >
          {employeeNumber}
        </SvgText>

        <Diamond cx={35} cy={79.2} r={0.65} />
        <Diamond cx={CENTER_X_MM} cy={79.2} r={1} />
        <Diamond cx={43} cy={79.2} r={0.65} />

        <g stroke={BLACK}>
          <line
            x1={mm(INNER_FRAME_INSET_MM)}
            y1={mm(84.3)}
            x2={mm(PAGE_WIDTH_MM - INNER_FRAME_INSET_MM)}
            y2={mm(84.3)}
            strokeWidth={0.7}
          />
          <line
            x1={mm(INNER_FRAME_INSET_MM)}
            y1={mm(84.95)}
            x2={mm(PAGE_WIDTH_MM - INNER_FRAME_INSET_MM)}
            y2={mm(84.95)}
            strokeWidth={0.35}
          />
        </g>

        <SvgText
          baselineMm={centerBaselineMm(88.9, nameSize)}
          fontSize={nameSize}
          letterSpacing={0.4}
        >
          {name}
        </SvgText>

        {detailRows.map((row, index) => {
          const top = DETAIL_ROW_TOPS_MM[index];
          const baselineMm = top + detailBaselineOffsetMm;

          return (
            <g key={row.label}>
              <SvgText
                xMm={CONTENT_LEFT_MM}
                baselineMm={baselineMm}
                fontSize={DETAIL_LABEL_SIZE}
                letterSpacing={1.1}
                anchor="start"
              >
                {row.label}
              </SvgText>
              <SvgText
                xMm={CONTENT_RIGHT_MM}
                baselineMm={baselineMm}
                fontSize={DETAIL_VALUE_SIZE}
                anchor="end"
              >
                {fitChars(row.value, detailValueMaxChars)}
              </SvgText>
              <line
                x1={mm(CONTENT_LEFT_MM)}
                y1={mm(top + 3.9)}
                x2={mm(CONTENT_RIGHT_MM)}
                y2={mm(top + 3.9)}
                stroke={BLACK}
                strokeWidth={0.35}
              />
            </g>
          );
        })}

        {TICKET_STUB_LABELS.map((label, index) => {
          const top = STUB_TOP_MM + index * STUB_HEIGHT_MM;
          const centerY = top + STUB_HEIGHT_MM / 2;
          const labelSpacing = 1.7;
          const approxLabelWidthPt =
            label.length * 8 * 0.68 + (label.length - 1) * labelSpacing;
          const starOffset = approxLabelWidthPt / MM_TO_PT / 2 + 3;

          return (
            <g key={label}>
              <circle
                cx={mm(OUTER_FRAME_INSET_MM)}
                cy={mm(top)}
                r={mm(1.9)}
                fill={PAPER}
              />
              <circle
                cx={mm(PAGE_WIDTH_MM - OUTER_FRAME_INSET_MM)}
                cy={mm(top)}
                r={mm(1.9)}
                fill={PAPER}
              />
              <line
                x1={mm(4.7)}
                y1={mm(top)}
                x2={mm(PAGE_WIDTH_MM - 4.7)}
                y2={mm(top)}
                stroke={BLACK}
                strokeWidth={0.65}
                strokeDasharray="2.4 2"
              />

              <SvgText
                baselineMm={centerBaselineMm(centerY, 8)}
                fontSize={8}
                letterSpacing={labelSpacing}
              >
                {label}
              </SvgText>
              <Diamond cx={CENTER_X_MM - starOffset} cy={centerY} r={0.75} />
              <Diamond cx={CENTER_X_MM + starOffset} cy={centerY} r={0.75} />
            </g>
          );
        })}
      </svg>
    </article>
  );
}
