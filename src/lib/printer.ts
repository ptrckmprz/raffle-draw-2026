import "server-only";

import fs from "fs";
import os from "os";
import path from "path";

import { buildTicketPdf } from "@/lib/ticket-pdf";
import type { RaffleEntry } from "@/types/entry";

export const PRINT_PAPER_SIZE = "Roll Paper 100 x 400 mm";

export class NoPrinterConfiguredError extends Error {
  constructor() {
    super("No printer is configured. Set PRINTER in .env and restart the app.");
    this.name = "NoPrinterConfiguredError";
  }
}

export class PrintingUnavailableError extends Error {
  constructor() {
    super(
      "Printing requires the server to run on the Windows PC that has the printer installed.",
    );
    this.name = "PrintingUnavailableError";
  }
}

export class TicketPrintFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicketPrintFailedError";
  }
}

export function getConfiguredPrinterName(): string | null {
  const name = process.env.PRINTER?.trim();
  return name ? name : null;
}

export async function printEntryTicket(
  entry: RaffleEntry,
): Promise<{ printerName: string }> {
  const printerName = getConfiguredPrinterName();

  if (!printerName) {
    throw new NoPrinterConfiguredError();
  }

  if (process.platform !== "win32") {
    throw new PrintingUnavailableError();
  }

  const pdfBuffer = await buildTicketPdf(entry);
  const filePath = path.join(
    os.tmpdir(),
    `raffle-ticket-${entry.id}-${Date.now()}.pdf`,
  );

  fs.writeFileSync(filePath, pdfBuffer);

  try {
    const { print } = await import("pdf-to-printer");

    console.log(
      "Printing on printer:",
      printerName,
      "Paper size:",
      PRINT_PAPER_SIZE,
    );

    await print(filePath, {
      printer: printerName,
      paperSize: PRINT_PAPER_SIZE,
      scale: "noscale",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new TicketPrintFailedError(
      `Could not print to "${printerName}". Check that the printer is on and the name matches Windows. ${reason}`,
    );
  } finally {
    setTimeout(() => {
      fs.unlink(filePath, () => {});
    }, 10_000);
  }

  return { printerName };
}

// PRINTER=Tysso Thermal Receipt Printer