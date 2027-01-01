"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { RaffleEntryDetail } from "@/types/entry";
import type { UpdateEntryWinnerInput } from "@/validations/entry";

export function useUpdateEntryWinner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: number;
      won: UpdateEntryWinnerInput["won"];
      prize?: UpdateEntryWinnerInput["prize"];
    }) =>
      fetchJson<RaffleEntryDetail>(`/api/entries/${input.id}`, {
        method: "PATCH",
        body: JSON.stringify({ won: input.won, prize: input.prize }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["entries"] }),
  });
}
