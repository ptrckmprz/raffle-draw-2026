"use client";

import { useCallback, useRef, useState } from "react";

import { usePrintTicket } from "@/hooks/printers/mutations/usePrintTicket";
import type { PrintTicketResult } from "@/types/printer";
import type { RaffleEntryDetail } from "@/types/entry";

export type PrintStatus = "idle" | "preparing" | "sent" | "error";

export type PrintTicketCallbacks = {
  onSuccess?: (result: PrintTicketResult) => void;
  onError?: (message: string) => void;
};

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
    (entry: RaffleEntryDetail, callbacks?: PrintTicketCallbacks) => {
      tokenRef.current += 1;
      const token = tokenRef.current;

      setPrintStatus("preparing");
      setPrintError(null);
      setPrintedPrinterName(null);

      void mutateAsync({ entryId: entry.id })
        .then((result) => {
          callbacks?.onSuccess?.(result);

          if (tokenRef.current !== token) {
            return;
          }

          setPrintedPrinterName(result.printerName);
          setPrintStatus("sent");
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to print the raffle ticket.";

          callbacks?.onError?.(message);

          if (tokenRef.current !== token) {
            return;
          }

          setPrintStatus("error");
          setPrintError(message);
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
