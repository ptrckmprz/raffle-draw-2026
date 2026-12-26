import { format } from "date-fns";

function toValidDate(value: string | Date | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toValidDate(value);

  return date ? format(date, "MMM d, yyyy · h:mm a") : "—";
}

export function formatEntryDate(value: string | Date | null | undefined): string {
  const date = toValidDate(value);

  return date ? format(date, "MMM d, yyyy") : "—";
}

export function formatEntryTime(value: string | Date | null | undefined): string {
  const date = toValidDate(value);

  return date ? format(date, "h:mm a") : "—";
}
