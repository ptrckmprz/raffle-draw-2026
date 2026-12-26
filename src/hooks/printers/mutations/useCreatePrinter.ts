"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { RafflePrinter } from "@/types/printer";
import type { CreatePrinterInput } from "@/validations/printer";

export function useCreatePrinter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePrinterInput) =>
      fetchJson<RafflePrinter>("/api/printers", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["printers"] }),
  });
}
