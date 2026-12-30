"use client";

import { useEffect, useState } from "react";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import type { RaffleEntryDetail } from "@/types/entry";

import { TicketPaper } from "./ticket-paper";
import type { PrintStatus } from "./use-ticket-print";

export type TicketPopupMode = "new" | "duplicate" | "reprint";

export type TicketPopupState = {
  seq: number;
  entry: RaffleEntryDetail;
  mode: TicketPopupMode;
};

type TicketPopupProps = {
  ticket: TicketPopupState | null;
  printStatus: PrintStatus;
  printError: string | null;
  printedPrinterName: string | null;
  printerName: string | null;
  onDismissed: (seq: number) => void;
};

const REVEAL_MS = 1600;
const CLOSE_MS = 220;
const SUCCESS_HOLD_MS = 700;
const ERROR_HOLD_MS = 4500;
const DUPLICATE_HOLD_MS = 2400;

export function TicketPopup({
  ticket,
  printStatus,
  printError,
  printedPrinterName,
  printerName,
  onDismissed,
}: TicketPopupProps) {
  if (!ticket) {
    return null;
  }

  return (
    <TicketPopupContent
      key={ticket.seq}
      ticket={ticket}
      printStatus={printStatus}
      printError={printError}
      printedPrinterName={printedPrinterName}
      printerName={printerName}
      onDismissed={onDismissed}
    />
  );
}

type TicketPopupContentProps = Omit<TicketPopupProps, "ticket"> & {
  ticket: TicketPopupState;
};

function TicketPopupContent({
  ticket,
  printStatus,
  printError,
  printedPrinterName,
  printerName,
  onDismissed,
}: TicketPopupContentProps) {
  const { entry, mode } = ticket;
  const isDuplicate = mode === "duplicate";
  const hasError = !isDuplicate && printStatus === "error";
  const [revealDone, setRevealDone] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isDuplicate) {
      return undefined;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setRevealDone(true),
      reducedMotion ? 0 : REVEAL_MS,
    );

    return () => window.clearTimeout(timer);
  }, [isDuplicate]);

  const printSettled =
    isDuplicate ||
    hasError ||
    (printStatus === "sent" && revealDone);

  useEffect(() => {
    if (!printSettled || isClosing) {
      return undefined;
    }

    const holdMs = isDuplicate
      ? DUPLICATE_HOLD_MS
      : hasError
        ? ERROR_HOLD_MS
        : SUCCESS_HOLD_MS;
    const timer = window.setTimeout(() => setIsClosing(true), holdMs);

    return () => window.clearTimeout(timer);
  }, [printSettled, isClosing, isDuplicate, hasError]);

  useEffect(() => {
    if (!isClosing) {
      return undefined;
    }

    const timer = window.setTimeout(() => onDismissed(ticket.seq), CLOSE_MS);

    return () => window.clearTimeout(timer);
  }, [isClosing, onDismissed, ticket.seq]);

  const isSuccess = !isDuplicate && printStatus === "sent" && revealDone;
  const isPrinting = !isDuplicate && !hasError && !isSuccess;
  const targetPrinter = printedPrinterName ?? printerName ?? "the printer";

  return (
    <div
      role={isDuplicate || hasError ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed inset-0 z-[var(--primitive-z-overlay)] flex items-start justify-center overflow-hidden px-4 pt-[max(1rem,3vh)]",
        !isClosing && "ticket-popup-enter",
        isClosing && "ticket-popup-exit",
      )}
    >
      <div className="ticket-print-scaler flex flex-col items-center">
        {isDuplicate ? (
          <div className="w-[82mm] max-w-[calc(100vw-2rem)] rounded-[var(--primitive-radius-surface)] border border-[var(--primitive-warning-border)] bg-[var(--primitive-warning-surface)] p-4 shadow-[var(--primitive-shadow-overlay)] backdrop-blur">
            <div className="flex items-start gap-2.5">
              <IconAlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-[var(--primitive-warning)]"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Already registered
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
                  Ticket{" "}
                  <span className="font-semibold text-[var(--foreground)]">
                    #{entry.raffleNo}
                  </span>{" "}
                  was already registered. No duplicate ticket printed.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="relative z-10 h-[0.6rem] w-[calc(78mm+1.5rem)] rounded-full border border-black/20 bg-[#1c1c1c] shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
              <span className="absolute inset-x-4 top-1/2 h-[0.16rem] -translate-y-1/2 rounded-full bg-black" />
            </div>

            <div
              className={cn(
                "ticket-print-window relative -mt-[0.2rem] w-[78mm]",
                isPrinting && "ticket-print-paper",
              )}
            >
              <TicketPaper entry={entry} />
            </div>

            <div
              className={cn(
                "mt-3 flex max-w-[86mm] items-center justify-center gap-2 rounded-[1.25rem] border px-3.5 py-1.5 text-center text-xs font-medium shadow-sm",
                isSuccess &&
                  "border-[var(--primitive-success-border)] bg-[var(--primitive-success-surface)] text-[var(--foreground)]",
                isPrinting &&
                  "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]",
                hasError &&
                  "border-[var(--primitive-destructive-border)] bg-[var(--primitive-destructive-surface)] text-[var(--foreground)]",
              )}
            >
              {isPrinting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]"
                  />
                  <span>Printing ticket…</span>
                </>
              ) : null}

              {isSuccess ? (
                <>
                  <IconCircleCheck
                    aria-hidden="true"
                    className="size-4 shrink-0 text-[var(--primitive-success)]"
                  />
                  <span>Sent to {targetPrinter}</span>
                </>
              ) : null}

              {hasError ? (
                <>
                  <IconInfoCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 self-start text-[var(--primitive-destructive)]"
                  />
                  <span className="text-left">
                    Printing failed:{" "}
                    {printError ?? "Unable to print the raffle ticket."}
                  </span>
                </>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
