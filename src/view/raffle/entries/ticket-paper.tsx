import { cn } from "@/lib/utils";
import type { RaffleEntryDetail } from "@/types/entry";
import { formatDateTime } from "@/utils/format-date";

type TicketPaperProps = {
  entry: RaffleEntryDetail;
  variant?: "screen" | "print";
};

function TicketDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <>
      <dt className="font-semibold uppercase tracking-[0.12em] text-neutral-500">
        {label}
      </dt>
      <dd className="line-clamp-1 min-w-0 text-right font-semibold text-neutral-900">
        {value || "—"}
      </dd>
    </>
  );
}

export function TicketPaper({ entry, variant = "screen" }: TicketPaperProps) {
  return (
    <article
      className={cn(
        "ticket-paper",
        variant === "screen" &&
          "rounded-[1.35rem] shadow-[var(--primitive-shadow-overlay)] ring-1 ring-black/10",
      )}
      aria-label={`Raffle ticket ${entry.raffleNo} for ${entry.fullName}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[6.5pt] font-semibold uppercase tracking-[0.24em] text-neutral-500">
            Casino Plus Employee Event
          </p>
          <p className="mt-[1mm] font-[family-name:var(--font-display)] text-[20pt] leading-none tracking-[0.05em] text-neutral-950">
            Raffle Entry
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cp_logo.png"
          alt="Casino Plus"
          className="h-[8mm] w-auto shrink-0 object-contain"
        />
      </header>

      <div className="mt-[3.5mm] text-center">
        <p className="text-[6pt] font-semibold uppercase tracking-[0.3em] text-neutral-500">
          Your lucky number
        </p>
        <p className="font-[family-name:var(--font-display)] text-[46pt] leading-[0.95] tracking-[0.05em] text-[#d81f2a]">
          #{entry.raffleNo}
        </p>
      </div>

      <div className="ticket-paper__rule mt-[3mm]" />

      <div className="flex flex-1 flex-col items-center justify-center py-[3mm]">
        <div className="rounded-[2mm] border border-dashed border-neutral-300 p-[1.2mm]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={entry.qrCodeDataUrl}
            alt={`QR code for raffle entry ${entry.raffleNo}`}
            className="size-[36mm]"
          />
        </div>
        <p className="mt-[1.5mm] text-[5.5pt] font-medium uppercase tracking-[0.22em] text-neutral-500">
          Scan to verify entry
        </p>
      </div>

      <div className="ticket-paper__rule" />

      <div className="pt-[3mm] text-center">
        <p className="line-clamp-2 font-[family-name:var(--font-display)] text-[16pt] leading-[1.05] tracking-[0.035em] text-neutral-950 uppercase">
          {entry.fullName}
        </p>
        <dl className="mt-[2mm] grid grid-cols-[auto_1fr] gap-x-[2.5mm] gap-y-[0.8mm] text-left text-[7pt] leading-[1.25]">
          <TicketDetail label="Employee ID" value={entry.employeeId} />
          <TicketDetail label="Department" value={entry.department} />
          <TicketDetail label="Position" value={entry.position} />
        </dl>
      </div>

      <footer className="mt-auto pt-[2.5mm]">
        <div className="ticket-paper__rule" />
        <div className="flex items-end justify-between gap-2 pt-[2mm]">
          <div>
            <p className="text-[5.5pt] font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Registered
            </p>
            <p className="mt-[0.4mm] text-[6.5pt] font-medium text-neutral-700">
              {formatDateTime(entry.createdAt)}
            </p>
          </div>
          <p className="font-[family-name:var(--font-display)] text-[15pt] leading-none tracking-[0.06em] text-[#d81f2a]">
            Good luck!
          </p>
        </div>
      </footer>
    </article>
  );
}
