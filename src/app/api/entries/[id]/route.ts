import { NextResponse, type NextRequest } from "next/server";

import { getEntryDetail, updateEntryWinner } from "@/lib/entry";
import { entryIdSchema, updateEntryWinnerSchema } from "@/validations/entry";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await params;
    const parsedId = entryIdSchema.safeParse(rawId);

    if (!parsedId.success) {
      return NextResponse.json(
        { error: parsedId.error.issues[0]?.message ?? "Invalid entry ID." },
        { status: 400 },
      );
    }

    const entry = await getEntryDetail(parsedId.data);

    if (!entry) {
      return NextResponse.json(
        { error: "Raffle entry not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(entry);
  } catch (error) {
    console.error("Unable to load raffle entry:", error);

    return NextResponse.json(
      { error: "Unable to load the raffle entry." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await params;
    const parsedId = entryIdSchema.safeParse(rawId);

    if (!parsedId.success) {
      return NextResponse.json(
        { error: parsedId.error.issues[0]?.message ?? "Invalid entry ID." },
        { status: 400 },
      );
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = updateEntryWinnerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    const entry = await updateEntryWinner(parsedId.data, parsed.data);

    if (!entry) {
      return NextResponse.json(
        { error: "Raffle entry not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(entry);
  } catch (error) {
    console.error("Unable to update raffle entry winner:", error);

    return NextResponse.json(
      { error: "Unable to update the raffle entry." },
      { status: 500 },
    );
  }
}
