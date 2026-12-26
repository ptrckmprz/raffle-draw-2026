import { format } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";

import { buildEntriesWorkbook } from "@/lib/entry-export";
import { listEntriesForExport } from "@/lib/entry";
import { exportEntriesQuerySchema } from "@/validations/entry";

function readQueryObject(request: NextRequest): Record<string, string> {
  return Object.fromEntries(
    Array.from(request.nextUrl.searchParams.entries()).filter(
      ([, value]) => value !== "",
    ),
  );
}

export async function GET(request: NextRequest) {
  try {
    const parsed = exportEntriesQuerySchema.safeParse(
      readQueryObject(request),
    );

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query." },
        { status: 400 },
      );
    }

    const entries = await listEntriesForExport(parsed.data.search);
    const workbook = await buildEntriesWorkbook(entries);
    const filename = `casino-plus-raffle-entries-${format(new Date(), "yyyy-MM-dd")}.xlsx`;

    return new NextResponse(new Uint8Array(workbook), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Unable to export raffle entries:", error);

    return NextResponse.json(
      { error: "Unable to export raffle entries." },
      { status: 500 },
    );
  }
}
