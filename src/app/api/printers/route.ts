import { NextResponse, type NextRequest } from "next/server";

import {
  createPrinter,
  listPrinters,
  PrinterNameTakenError,
} from "@/lib/printer";
import { createPrinterSchema } from "@/validations/printer";

export async function GET() {
  try {
    const printers = await listPrinters();
    const activePrinter = printers.find((printer) => printer.isActive) ?? null;

    return NextResponse.json({ printers, activePrinter });
  } catch (error) {
    console.error("Unable to list printers:", error);

    return NextResponse.json(
      { error: "Unable to load printers." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = createPrinterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    const printer = await createPrinter(parsed.data);

    return NextResponse.json(printer, { status: 201 });
  } catch (error) {
    if (error instanceof PrinterNameTakenError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("Unable to add printer:", error);

    return NextResponse.json(
      { error: "Unable to add the printer." },
      { status: 500 },
    );
  }
}
