import type { Metadata } from "next";

import { EntryVerificationView } from "@/view/raffle/verify";

export const metadata: Metadata = {
  title: "Verify Raffle Entry",
};

export default async function VerifyEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <EntryVerificationView entryId={id} />;
}
