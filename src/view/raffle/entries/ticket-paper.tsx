import type { RaffleEntryDetail } from "@/types/entry";
import { TICKET_STUB_LABELS } from "@/utils/ticket-stubs";

type TicketPaperProps = {
  entry: RaffleEntryDetail;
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
      <dt className="font-bold uppercase tracking-[0.12em] text-black">
        {label}
      </dt>
      <dd className="line-clamp-1 min-w-0 text-right font-bold text-black">
        {value || "—"}
      </dd>
    </>
  );
}

export function TicketPaper({ entry }: TicketPaperProps) {
  return (
    <article
      className="ticket-paper rounded-[1.35rem] shadow-[var(--primitive-shadow-overlay)] ring-1 ring-black/10"
      aria-label={`Raffle ticket ${entry.raffleNo} for ${entry.fullName}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[6.5pt] font-bold uppercase tracking-[0.24em] text-black">
            Casino Plus Employee Event
          </p>
          <p className="mt-[1mm] text-[18pt] leading-none font-bold tracking-[0.05em] text-black">
            Raffle Entry
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cp_logo.png"
          alt="Casino Plus"
          className="h-[7mm] w-auto shrink-0 object-contain"
        />
      </header>

      <div className="mt-[2mm] text-center">
        <p className="text-[6pt] font-bold uppercase tracking-[0.3em] text-black">
          Your lucky number
        </p>
        <p className="text-[34pt] leading-[0.95] font-bold tracking-[0.05em] text-black">
          #{entry.raffleNo}
        </p>
      </div>

      <div className="ticket-paper__rule mt-[2mm]" />

      <div className="flex justify-center py-[2mm]">
        <div className="rounded-[2mm] border border-dashed border-black p-[1.2mm]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={entry.qrCodeDataUrl}
            alt={`QR code for raffle entry ${entry.raffleNo}`}
            className="size-[28mm]"
          />
        </div>
      </div>

      <div className="ticket-paper__rule" />

      <div className="pt-[2.5mm] text-center">
        <p className="line-clamp-2 text-[14pt] leading-[1.05] font-bold tracking-[0.035em] text-black uppercase">
          {entry.fullName}
        </p>
        <dl className="mt-[1.5mm] grid grid-cols-[auto_1fr] gap-x-[2.5mm] gap-y-[0.6mm] text-left text-[6.5pt] leading-[1.2]">
          <TicketDetail label="Employee ID" value={entry.employeeId} />
          <TicketDetail label="Department" value={entry.department} />
          <TicketDetail label="Position" value={entry.position} />
        </dl>
      </div>

      <div className="mt-auto flex min-h-0 flex-1 flex-col pt-[2.5mm]">
        <div className="ticket-paper__rule" />
        {TICKET_STUB_LABELS.map((label, index) => (
          <div
            key={label}
            className={`flex min-h-0 flex-1 items-center justify-center ${
              index < TICKET_STUB_LABELS.length - 1
                ? "border-b border-dashed border-black"
                : ""
            }`}
          >
            <span className="text-[11pt] leading-none font-bold tracking-[0.08em] text-black uppercase">
              {label}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}
