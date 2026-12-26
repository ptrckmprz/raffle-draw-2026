import "server-only";

import fs from "fs";
import os from "os";
import path from "path";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getRaffleDb } from "@/lib/raffle-db";
import { buildTicketPdf } from "@/lib/ticket-pdf";
import type { PrintableRaffleEntry } from "@/types/entry";
import type { RafflePrinter } from "@/types/printer";
import type {
  CreatePrinterInput,
  UpdatePrinterInput,
} from "@/validations/printer";

/**
 * Windows printer driver paper size for the 78 × 160 mm ticket roll, fixed in
 * code now that printer names moved to the raffle_printers table.
 */
export const PRINT_PAPER_SIZE = "Roll Paper 100 x 400 mm";

const PRINTER_COLUMNS = `
  id,
  name,
  is_active,
  created_at,
  updated_at
`;

type PrinterRow = RowDataPacket & {
  id: number | string;
  name: string;
  is_active: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
};

type CountRow = RowDataPacket & {
  total: number | string;
};

export class PrinterNameTakenError extends Error {
  constructor() {
    super("A printer with this name already exists.");
    this.name = "PrinterNameTakenError";
  }
}

export class NoActivePrinterError extends Error {
  constructor() {
    super(
      "No active printer is configured. Open Printer settings in the header and add one.",
    );
    this.name = "NoActivePrinterError";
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

function toIsoString(value: Date | string): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? new Date().toISOString()
      : value.toISOString();
  }

  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const parsed = new Date(hasZone ? normalized : `${normalized}Z`);

  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

function mapPrinterRow(row: PrinterRow): RafflePrinter {
  return {
    id: Number(row.id),
    name: row.name,
    isActive: Boolean(row.is_active),
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

async function findPrinterRowById(id: number): Promise<PrinterRow | null> {
  const [rows] = await getRaffleDb().query<PrinterRow[]>(
    `SELECT ${PRINTER_COLUMNS} FROM raffle_printers WHERE id = ? LIMIT 1`,
    [id],
  );

  return rows[0] ?? null;
}

export async function listPrinters(): Promise<RafflePrinter[]> {
  const [rows] = await getRaffleDb().query<PrinterRow[]>(
    `
      SELECT ${PRINTER_COLUMNS}
      FROM raffle_printers
      ORDER BY is_active DESC, id ASC
    `,
  );

  return rows.map(mapPrinterRow);
}

export async function getActivePrinter(): Promise<RafflePrinter | null> {
  const [rows] = await getRaffleDb().query<PrinterRow[]>(
    `
      SELECT ${PRINTER_COLUMNS}
      FROM raffle_printers
      WHERE is_active = 1
      ORDER BY id ASC
      LIMIT 1
    `,
  );

  const row = rows[0];
  return row ? mapPrinterRow(row) : null;
}

export async function createPrinter(
  input: CreatePrinterInput,
): Promise<RafflePrinter> {
  const connection = await getRaffleDb().getConnection();

  try {
    await connection.beginTransaction();

    const [countRows] = await connection.query<CountRow[]>(
      "SELECT COUNT(*) AS total FROM raffle_printers",
    );
    const isFirstPrinter = Number(countRows[0]?.total ?? 0) === 0;

    const [result] = await connection.query<ResultSetHeader>(
      "INSERT INTO raffle_printers (name, is_active) VALUES (?, ?)",
      [input.name, isFirstPrinter ? 1 : 0],
    );

    await connection.commit();

    const row = await findPrinterRowById(Number(result.insertId));

    if (!row) {
      throw new Error("The printer was created but could not be loaded.");
    }

    return mapPrinterRow(row);
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw isDuplicateEntryError(error) ? new PrinterNameTakenError() : error;
  } finally {
    connection.release();
  }
}

export async function updatePrinter(
  id: number,
  input: UpdatePrinterInput,
): Promise<RafflePrinter | null> {
  const connection = await getRaffleDb().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<PrinterRow[]>(
      `SELECT ${PRINTER_COLUMNS} FROM raffle_printers WHERE id = ? LIMIT 1 FOR UPDATE`,
      [id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return null;
    }

    if (input.name !== undefined) {
      await connection.query("UPDATE raffle_printers SET name = ? WHERE id = ?", [
        input.name,
        id,
      ]);
    }

    if (input.isActive === true) {
      // One statement keeps at most one active printer across all rows.
      await connection.query(
        "UPDATE raffle_printers SET is_active = (id = ?)",
        [id],
      );
    } else if (input.isActive === false) {
      await connection.query(
        "UPDATE raffle_printers SET is_active = 0 WHERE id = ?",
        [id],
      );
    }

    await connection.commit();

    const row = await findPrinterRowById(id);
    return row ? mapPrinterRow(row) : null;
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw isDuplicateEntryError(error) ? new PrinterNameTakenError() : error;
  } finally {
    connection.release();
  }
}

export async function deletePrinter(id: number): Promise<boolean> {
  const [result] = await getRaffleDb().query<ResultSetHeader>(
    "DELETE FROM raffle_printers WHERE id = ?",
    [id],
  );

  return result.affectedRows > 0;
}

export async function printEntryTicket(
  entry: PrintableRaffleEntry,
): Promise<{ printerName: string }> {
  const printer = await getActivePrinter();

  if (!printer) {
    throw new NoActivePrinterError();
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
      printer.name,
      "Paper size:",
      PRINT_PAPER_SIZE,
    );

    await print(filePath, {
      printer: printer.name,
      paperSize: PRINT_PAPER_SIZE,
      scale: "noscale",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new TicketPrintFailedError(
      `Could not print to "${printer.name}". Check that the printer is on and the name matches Windows. ${reason}`,
    );
  } finally {
    setTimeout(() => {
      fs.unlink(filePath, () => {});
    }, 10_000);
  }

  return { printerName: printer.name };
}
