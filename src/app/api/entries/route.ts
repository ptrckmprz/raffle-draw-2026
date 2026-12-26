import { NextResponse, type NextRequest } from "next/server";

import { EmsUnavailableError } from "@/lib/ems";
import { listEntries, registerEntry } from "@/lib/entry";
import { resolveAppUrl } from "@/lib/ticket";
import {
  listEntriesQuerySchema,
  registerEntrySchema,
} from "@/validations/entry";

function readQueryObject(request: NextRequest): Record<string, string> {
  return Object.fromEntries(
    Array.from(request.nextUrl.searchParams.entries()).filter(
      ([, value]) => value !== "",
    ),
  );
}

export async function GET(request: NextRequest) {
  try {
    const parsed = listEntriesQuerySchema.safeParse(readQueryObject(request));

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query." },
        { status: 400 },
      );
    }

    return NextResponse.json(await listEntries(parsed.data));
  } catch (error) {
    console.error("Unable to list raffle entries:", error);

    return NextResponse.json(
      { error: "Unable to load raffle entries." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = registerEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    const result = await registerEntry(
      parsed.data.rfid,
      resolveAppUrl(request),
    );

    if (!result) {
      return NextResponse.json(
        { error: "No employee was found for this RFID card." },
        { status: 404 },
      );
    }

    return NextResponse.json(result, {
      status: result.alreadyRegistered ? 200 : 201,
    });
  } catch (error) {
    if (error instanceof EmsUnavailableError) {
      return NextResponse.json(
        {
          error:
            "Employee records are temporarily unavailable. The entry was not saved.",
        },
        { status: 503 },
      );
    }

    console.error("Unable to register raffle entry:", error);

    return NextResponse.json(
      { error: "Unable to register the raffle entry." },
      { status: 500 },
    );
  }
}
