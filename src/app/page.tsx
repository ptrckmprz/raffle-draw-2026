import { connection } from "next/server";

import { getConfiguredPrinterName } from "@/lib/printer";
import { EntriesView } from "@/view/raffle/entries";

export default async function HomePage() {
  await connection();

  return <EntriesView printerName={getConfiguredPrinterName()} />;
}
