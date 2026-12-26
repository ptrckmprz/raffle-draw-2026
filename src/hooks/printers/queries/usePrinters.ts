"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { PrinterListResponse } from "@/types/printer";

export function usePrinters() {
  return useQuery({
    queryKey: ["printers", "list"],
    queryFn: () => fetchJson<PrinterListResponse>("/api/printers"),
    refetchOnWindowFocus: true,
  });
}
