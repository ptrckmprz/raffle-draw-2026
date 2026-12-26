"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { RegisterEntryResult } from "@/types/entry";
import type { RegisterEntryInput } from "@/validations/entry";

export function useRegisterEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RegisterEntryInput) =>
      fetchJson<RegisterEntryResult>("/api/entries", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["entries"] }),
  });
}
