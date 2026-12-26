"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { RaffleEntryDetail } from "@/types/entry";

export function useEntry(id: number | null) {
  return useQuery({
    queryKey: ["entries", "detail", id],
    queryFn: () => fetchJson<RaffleEntryDetail>(`/api/entries/${id}`),
    enabled: id !== null && Number.isSafeInteger(id) && id > 0,
  });
}
