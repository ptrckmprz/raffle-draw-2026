import { z } from "zod";

export const ENTRY_SORT_FIELDS = [
  "raffleNo",
  "fullName",
  "department",
  "createdAt",
] as const;

export const SORT_ORDERS = ["asc", "desc"] as const;

export const ENTRY_WON_FILTERS = ["all", "won", "not-won"] as const;

export const ENTRY_PAGE_SIZES = [10, 20, 50, 100] as const;

export type EntrySortField = (typeof ENTRY_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];
export type EntryWonFilter = (typeof ENTRY_WON_FILTERS)[number];

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value === "string") {
    return Number(value);
  }

  return value;
}

export const registerEntrySchema = z.object({
  rfid: z
    .string({ error: "RFID is required." })
    .trim()
    .min(1, "RFID is required.")
    .max(64, "RFID is too long."),
});

export const entryIdSchema = z
  .string({ error: "Invalid entry ID." })
  .trim()
  .regex(/^[1-9]\d*$/, "Invalid entry ID.")
  .transform(Number)
  .refine(
    (value) => Number.isSafeInteger(value) && value > 0,
    "Invalid entry ID.",
  );

export const listEntriesQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Search must be 100 characters or fewer.")
    .optional()
    .default(""),
  page: z.preprocess(
    toOptionalNumber,
    z
      .number({ error: "Page must be a number." })
      .int("Page must be a whole number.")
      .min(1, "Page must be at least 1.")
      .default(1),
  ),
  pageSize: z.preprocess(
    toOptionalNumber,
    z
      .number({ error: "Page size must be a number." })
      .int("Page size must be a whole number.")
      .refine(
        (value) =>
          (ENTRY_PAGE_SIZES as readonly number[]).includes(value),
        "Page size is not supported.",
      )
      .default(20),
  ),
  sort: z
    .enum(ENTRY_SORT_FIELDS, { error: "Invalid sort field." })
    .optional()
    .default("createdAt"),
  order: z
    .enum(SORT_ORDERS, { error: "Invalid sort order." })
    .optional()
    .default("desc"),
  won: z
    .enum(ENTRY_WON_FILTERS, { error: "Invalid won filter." })
    .optional()
    .default("all"),
});

export const updateEntryWinnerSchema = z
  .object({
    won: z.boolean({ error: "Won is required." }),
    prize: z
      .string()
      .trim()
      .max(255, "Prize must be 255 characters or fewer.")
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.won && !value.prize) {
      ctx.addIssue({
        code: "custom",
        path: ["prize"],
        message: "Prize is required when the employee won.",
      });
    }
  });

export const exportEntriesQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Search must be 100 characters or fewer.")
    .optional()
    .default(""),
  won: z
    .enum(ENTRY_WON_FILTERS, { error: "Invalid won filter." })
    .optional()
    .default("all"),
});

export type RegisterEntryInput = z.infer<typeof registerEntrySchema>;
export type ListEntriesQuery = z.infer<typeof listEntriesQuerySchema>;
export type ExportEntriesQuery = z.infer<typeof exportEntriesQuerySchema>;
export type UpdateEntryWinnerInput = z.infer<
  typeof updateEntryWinnerSchema
>;
