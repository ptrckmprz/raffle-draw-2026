"use client";

import { useCallback, useRef, useState } from "react";

import { usePrintTicket } from "@/hooks/printers/mutations/usePrintTicket";
import type { RaffleEntryDetail } from "@/types/entry";

export type PrintStatus = "idle" | "preparing" | "sent" | "error";

/**
 * Sends the ticket to the server, which builds the PDF and prints it on the
 * selected Windows printer through pdf-to-printer. No browser print dialog is
 * involved.
 */
export function useTicketPrint() {
  const printMutation = usePrintTicket();
  const { mutateAsync } = printMutation;
  const [printStatus, setPrintStatus] = useState<PrintStatus>("idle");
  const [printError, setPrintError] = useState<string | null>(null);
  const [printedPrinterName, setPrintedPrinterName] = useState<string | null>(
    null,
  );
  const tokenRef = useRef(0);

  const printTicket = useCallback(
    (entry: RaffleEntryDetail) => {
      tokenRef.current += 1;
      const token = tokenRef.current;

      setPrintStatus("preparing");
      setPrintError(null);
      setPrintedPrinterName(null);

      void mutateAsync({ entryId: entry.id })
        .then((result) => {
          if (tokenRef.current !== token) {
            return;
          }

          setPrintedPrinterName(result.printerName);
          setPrintStatus("sent");
        })
        .catch((error: unknown) => {
          if (tokenRef.current !== token) {
            return;
          }

          setPrintStatus("error");
          setPrintError(
            error instanceof Error
              ? error.message
              : "Unable to print the raffle ticket.",
          );
        });
    },
    [mutateAsync],
  );

  const resetPrintStatus = useCallback(() => {
    tokenRef.current += 1;
    setPrintStatus("idle");
    setPrintError(null);
    setPrintedPrinterName(null);
  }, []);

  return {
    printStatus,
    printError,
    printedPrinterName,
    printTicket,
    resetPrintStatus,
  };
}
