"use client";

import {
  IconCircleCheck,
  IconInfoCircle,
  IconPrinter,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Button } from "@/components/wensity/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/wensity/dialog";
import type { RaffleEntryDetail } from "@/types/entry";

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

const MODE_TITLE: Record<TicketDialogMode, string> = {
  new: "Entry registered",
  duplicate: "Already registered",
  reprint: "Reprint ticket",
};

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
        className="max-h-[calc(100dvh-2rem)] max-w-[420px] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{MODE_TITLE[mode]}</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {mode === "duplicate" ? (
            <Alert
              variant="warning"
              title="No duplicate ticket printed"
              description={`Ticket #${entry.raffleNo} was already registered.`}
              icon={<IconInfoCircle />}
            />
          ) : null}

          {printStatus === "preparing" ? (
            <Alert
              variant="info"
              title={`Sending to ${targetPrinter}…`}
              icon={<IconPrinter />}
            />
          ) : null}

          {printStatus === "sent" ? (
            <Alert
              variant="success"
              title={`Sent to ${sentPrinter}`}
              icon={<IconCircleCheck />}
            />
          ) : null}

          {printStatus === "error" ? (
            <Alert
              variant="error"
              title="Printing failed"
              description={printError ?? "Unable to print the raffle ticket."}
              icon={<IconInfoCircle />}
            />
          ) : null}

          <div className="flex justify-center">
            <TicketPaper entry={entry} />
          </div>
        </DialogBody>

        <DialogFooter>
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
