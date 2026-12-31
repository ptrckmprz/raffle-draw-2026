import { z } from "zod";

export const printTicketSchema = z.object({
  entryId: z
    .number({ error: "Entry ID must be a number." })
    .int("Entry ID must be a whole number.")
    .positive("Entry ID must be positive."),
});

export type PrintTicketInput = z.infer<typeof printTicketSchema>;
