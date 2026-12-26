import { NextResponse, type NextRequest } from "next/server";

import {
  deletePrinter,
  PrinterNameTakenError,
  updatePrinter,
} from "@/lib/printer";
import { printerIdSchema, updatePrinterSchema } from "@/validations/printer";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { id: rawId } = await params;
    const parsedId = printerIdSchema.safeParse(rawId);

    if (!parsedId.success) {
      return NextResponse.json(
        { error: parsedId.error.issues[0]?.message ?? "Invalid printer ID." },
        { status: 400 },
      );
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsedBody = updatePrinterSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    const printer = await updatePrinter(parsedId.data, parsedBody.data);

    if (!printer) {
      return NextResponse.json(
        { error: "Printer not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(printer);
  } catch (error) {
    if (error instanceof PrinterNameTakenError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("Unable to update printer:", error);

    return NextResponse.json(
      { error: "Unable to update the printer." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id: rawId } = await params;
    const parsedId = printerIdSchema.safeParse(rawId);

    if (!parsedId.success) {
      return NextResponse.json(
        { error: parsedId.error.issues[0]?.message ?? "Invalid printer ID." },
        { status: 400 },
      );
    }

    const deleted = await deletePrinter(parsedId.data);

    if (!deleted) {
      return NextResponse.json(
        { error: "Printer not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to delete printer:", error);

    return NextResponse.json(
      { error: "Unable to delete the printer." },
      { status: 500 },
    );
  }
}
