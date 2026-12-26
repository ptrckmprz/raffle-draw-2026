"use client";

import {
  IconCircleCheck,
  IconInfoCircle,
  IconPrinter,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Badge, type BadgeVariant } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/wensity/dialog";
import type { RaffleEntryDetail } from "@/types/entry";
import { formatDateTime } from "@/utils/format-date";

import { TicketPaper } from "./ticket-paper";
import type { PrintStatus } from "./use-ticket-print";

export type TicketDialogMode = "new" | "duplicate" | "reprint";

export type TicketDialogState = {
  entry: RaffleEntryDetail;
  mode: TicketDialogMode;
};

type TicketDialogProps = {
  ticket: TicketDialogState | null;
  printStatus: PrintStatus;
  printError: string | null;
  printedPrinterName: string | null;
  printerName: string | null;
  onClose: () => void;
  onReprint: () => void;
};

const MODE_COPY: Record<
  TicketDialogMode,
  { title: string; description: string; badge: string; badgeVariant: BadgeVariant }
> = {
  new: {
    title: "Entry registered!",
    description: "The raffle ticket is being sent to the selected printer.",
    badge: "New entry",
    badgeVariant: "success",
  },
  duplicate: {
    title: "Already registered",
    description: "This employee already has a raffle entry.",
    badge: "Existing entry",
    badgeVariant: "warning",
  },
  reprint: {
    title: "Reprint ticket",
    description: "Sending another copy of the existing raffle ticket.",
    badge: "Reprint",
    badgeVariant: "outline",
  },
};

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-xs font-medium text-[var(--muted-foreground)]">
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm font-medium break-words text-[var(--foreground)]">
        {value || "—"}
      </dd>
    </div>
  );
}

export function TicketDialog({
  ticket,
  printStatus,
  printError,
  printedPrinterName,
  printerName,
  onClose,
  onReprint,
}: TicketDialogProps) {
  if (!ticket) {
    return null;
  }

  const { entry, mode } = ticket;
  const copy = MODE_COPY[mode];
  const isPrinting = printStatus === "preparing";
  const targetPrinter = printerName ?? "the selected printer";
  const sentPrinter = printedPrinterName ?? printerName ?? "the printer";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPrinting) {
          onClose();
        }
      }}
    >
      <DialogContent
        showClose={false}
        accessibilityTitle={`Raffle ticket ${entry.raffleNo}`}
        className="max-h-[calc(100dvh-2rem)] max-w-[920px] overflow-y-auto"
      >
        <DialogHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pr-5 sm:pr-6">
          <div className="min-w-0">
            <DialogTitle className="text-lg sm:text-xl">
              {copy.title}
            </DialogTitle>
            <DialogDescription>{copy.description}</DialogDescription>
          </div>
          <Badge variant={copy.badgeVariant} dot>
            {copy.badge}
          </Badge>
        </DialogHeader>

        <DialogBody className="p-0">
          <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
            <div className="flex justify-center md:justify-start">
              <TicketPaper entry={entry} />
            </div>

            <div className="min-w-0 space-y-4">
              {mode === "duplicate" ? (
                <Alert
                  variant="warning"
                  title="No duplicate ticket was printed"
                  description={`This RFID card is already assigned ticket #${entry.raffleNo}. Use Reprint ticket only if the employee needs another copy.`}
                  icon={<IconInfoCircle />}
                />
              ) : null}

              {printStatus === "preparing" ? (
                <Alert
                  variant="info"
                  title={`Sending to ${targetPrinter}…`}
                  description="The server is building the ticket PDF and sending it to the printer."
                  icon={<IconPrinter />}
                />
              ) : null}

              {printStatus === "sent" ? (
                <Alert
                  variant="success"
                  title={`Ticket sent to ${sentPrinter}`}
                  description="Check the printer if no ticket comes out, then use Reprint ticket."
                  icon={<IconCircleCheck />}
                />
              ) : null}

              {printStatus === "error" ? (
                <Alert
                  variant="error"
                  title="Printing failed"
                  description={`${printError ?? "Unable to print the raffle ticket."} Open Printer settings in the header to check the printer, then use Reprint ticket.`}
                  icon={<IconInfoCircle />}
                />
              ) : null}

              <div className="rounded-[var(--primitive-radius-surface)] border border-[var(--border)] bg-[var(--muted)]/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                      Raffle number
                    </p>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-4xl leading-none tracking-[0.05em] text-[var(--brand-red)]">
                      #{entry.raffleNo}
                    </p>
                  </div>
                  <Badge variant="neutral" radius="sm" className="mt-0.5">
                    Saved
                  </Badge>
                </div>

                <p className="mt-3 text-base font-semibold break-words text-[var(--foreground)]">
                  {entry.fullName}
                </p>

                <dl className="mt-3 space-y-2 border-t border-[var(--border)] pt-3">
                  <SummaryRow label="Employee ID" value={entry.employeeId} />
                  <SummaryRow label="Department" value={entry.department} />
                  <SummaryRow label="Position" value={entry.position} />
                  <SummaryRow
                    label="Registered"
                    value={formatDateTime(entry.createdAt)}
                  />
                </dl>
              </div>

              <p className="flex gap-2 text-xs leading-5 text-[var(--muted-foreground)]">
                <IconPrinter className="mt-0.5 size-4 shrink-0" />
                Tickets print on the server directly to the selected Windows
                printer. The app can confirm the job was sent, not that paper
                physically came out.
              </p>
            </div>
          </div>
        </DialogBody>

        <DialogFooter className="sm:items-center">
          <p className="mr-auto hidden max-w-[45%] truncate text-xs text-[var(--muted-foreground)] sm:block">
            {printerName ? `Printer: ${printerName}` : "No printer selected"}
          </p>
          <Button
            variant="outline"
            onClick={onReprint}
            loading={isPrinting}
            disabled={isPrinting}
            leftIcon={isPrinting ? undefined : <IconPrinter aria-hidden="true" />}
          >
            {isPrinting ? "Sending…" : "Reprint ticket"}
          </Button>
          <Button onClick={onClose} disabled={isPrinting}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
