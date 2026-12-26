import { z } from "zod";

export const printerNameSchema = z
  .string({ error: "Printer name is required." })
  .trim()
  .min(1, "Printer name is required.")
  .max(255, "Printer name must be 255 characters or fewer.");

export const printerIdSchema = z
  .string({ error: "Invalid printer ID." })
  .trim()
  .regex(/^[1-9]\d*$/, "Invalid printer ID.")
  .transform(Number)
  .refine(
    (value) => Number.isSafeInteger(value) && value > 0,
    "Invalid printer ID.",
  );

export const createPrinterSchema = z.object({
  name: printerNameSchema,
});

export const updatePrinterSchema = z
  .object({
    name: printerNameSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.isActive !== undefined,
    "Provide a printer name or active state to update.",
  );

export const printTicketSchema = z.object({
  entryId: z
    .number({ error: "Entry ID must be a number." })
    .int("Entry ID must be a whole number.")
    .positive("Entry ID must be positive."),
});

export type CreatePrinterInput = z.infer<typeof createPrinterSchema>;
export type UpdatePrinterInput = z.infer<typeof updatePrinterSchema>;
export type PrintTicketInput = z.infer<typeof printTicketSchema>;
