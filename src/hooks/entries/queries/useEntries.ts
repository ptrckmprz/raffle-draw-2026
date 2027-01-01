"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { PaginatedResponse } from "@/types/api";
import type { ListEntriesParams, RaffleEntry } from "@/types/entry";

function buildQueryString(params: ListEntriesParams): string {
  const searchParams = new URLSearchParams();

  if (params.search) {
    searchParams.set("search", params.search);
  }

  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }

  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }

  if (params.sort) {
    searchParams.set("sort", params.sort);
  }

  if (params.order) {
    searchParams.set("order", params.order);
  }

  if (params.won && params.won !== "all") {
    searchParams.set("won", params.won);
  }

  return searchParams.toString();
}

export function useEntries(params: ListEntriesParams) {
  return useQuery({
    queryKey: ["entries", "list", params],
    queryFn: () =>
      fetchJson<PaginatedResponse<RaffleEntry>>(
        `/api/entries?${buildQueryString(params)}`,
      ),
    placeholderData: keepPreviousData,
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
