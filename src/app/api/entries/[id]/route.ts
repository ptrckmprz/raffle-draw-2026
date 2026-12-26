import { NextResponse, type NextRequest } from "next/server";

import { getEntryDetail } from "@/lib/entry";
import { resolveAppUrl } from "@/lib/ticket";
import { entryIdSchema } from "@/validations/entry";

export async function GET(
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

    const entry = await getEntryDetail(parsedId.data, resolveAppUrl(request));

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
