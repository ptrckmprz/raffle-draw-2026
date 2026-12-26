"use client";

import { createPortal } from "react-dom";

import type { RaffleEntryDetail } from "@/types/entry";

import { TicketPaper } from "./ticket-paper";

export function TicketPrintPortal({
  entry,
}: {
  entry: RaffleEntryDetail | null;
}) {
  if (!entry || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div id="ticket-print-root" className="ticket-print-root" aria-hidden="true">
      <TicketPaper entry={entry} variant="print" />
    </div>,
    document.body,
  );
}
