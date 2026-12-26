import { NextResponse, type NextRequest } from "next/server";

import { getEntryForPrint } from "@/lib/entry";
import {
  NoActivePrinterError,
  printEntryTicket,
  PrintingUnavailableError,
  TicketPrintFailedError,
} from "@/lib/printer";
import { resolveAppUrl } from "@/lib/ticket";
import { printTicketSchema } from "@/validations/printer";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = printTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    const entry = await getEntryForPrint(
      parsed.data.entryId,
      resolveAppUrl(request),
    );

    if (!entry) {
      return NextResponse.json(
        { error: "Raffle entry not found." },
        { status: 404 },
      );
    }

    const { printerName } = await printEntryTicket(entry);

    return NextResponse.json({
      ok: true,
      printerName,
      message: `Ticket printed on ${printerName}.`,
    });
  } catch (error) {
    if (error instanceof NoActivePrinterError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof PrintingUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    if (error instanceof TicketPrintFailedError) {
      console.error("Ticket print failed:", error.message);

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    console.error("Unable to print raffle ticket:", error);

    return NextResponse.json(
      { error: "Unable to print the raffle ticket." },
      { status: 500 },
    );
  }
}
