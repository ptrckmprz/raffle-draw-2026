"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { RafflePrinter } from "@/types/printer";
import type { UpdatePrinterInput } from "@/validations/printer";

type UpdatePrinterVariables = {
  id: number;
  input: UpdatePrinterInput;
};

export function useUpdatePrinter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: UpdatePrinterVariables) =>
      fetchJson<RafflePrinter>(`/api/printers/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["printers"] }),
  });
}
