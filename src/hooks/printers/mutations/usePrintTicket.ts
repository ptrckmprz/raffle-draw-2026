"use client";

import { useMutation } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { PrintTicketResult } from "@/types/printer";
import type { PrintTicketInput } from "@/validations/printer";

export function usePrintTicket() {
  return useMutation({
    mutationFn: (input: PrintTicketInput) =>
      fetchJson<PrintTicketResult>("/api/print", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  });
}
