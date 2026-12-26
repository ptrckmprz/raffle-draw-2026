"use client";

import type { ReactNode } from "react";
import {
  IconCalendar,
  IconId,
  IconPrinter,
  IconQrcode,
  IconUser,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/wensity/dialog";
import { useEntry } from "@/hooks/entries/queries/useEntry";
import type { RaffleEntryDetail } from "@/types/entry";
import { formatDateTime } from "@/utils/format-date";

type EntryDetailsDialogProps = {
  entryId: number | null;
  onClose: () => void;
  onReprint: (entry: RaffleEntryDetail) => void;
};

function initialsFor(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--muted)]/50 p-3">
      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
        <span className="text-[var(--brand-red)] [&_svg]:size-3.5">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-semibold break-words text-[var(--foreground)]">
        {value || "—"}
      </dd>
    </div>
  );
}

export function EntryDetailsDialog({
  entryId,
  onClose,
  onReprint,
}: EntryDetailsDialogProps) {
  const { data, isPending, isError, error, refetch, isFetching } =
    useEntry(entryId);

  if (entryId === null) {
    return null;
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        accessibilityTitle="Entry details"
        className="max-h-[calc(100dvh-2rem)] max-w-[640px] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>Entry details</DialogTitle>
          <DialogDescription>
            Review the saved employee details, then reprint the ticket if needed.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {isPending ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <span className="size-7 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
              <p className="text-sm text-[var(--muted-foreground)]">
                Loading entry details…
              </p>
            </div>
          ) : null}

          {isError ? (
            <Alert
              variant="error"
              title="Unable to load entry"
              description={
                error instanceof Error
                  ? error.message
                  : "The raffle entry could not be loaded."
              }
              action={
                <Button
                  size="sm"
                  variant="outline"
                  loading={isFetching}
                  onClick={() => void refetch()}
                >
                  Retry
                </Button>
              }
            />
          ) : null}

          {data ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {data.photoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.photoDataUrl}
                    alt={data.fullName}
                    className="size-24 shrink-0 rounded-[var(--primitive-radius-surface)] object-cover ring-1 ring-black/10"
                  />
                ) : (
                  <div className="flex size-24 shrink-0 items-center justify-center rounded-[var(--primitive-radius-surface)] bg-[var(--brand-red-soft)] font-[family-name:var(--font-display)] text-4xl text-[var(--brand-red)]">
                    {initialsFor(data.fullName) || (
                      <IconUser className="size-9" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="brand"
                      radius="sm"
                      className="font-[family-name:var(--font-display)] text-base leading-none tracking-[0.06em]"
                    >
                      #{data.raffleNo}
                    </Badge>
                    <Badge variant="success" dot>
                      Registered
                    </Badge>
                  </div>
                  <h3 className="mt-2 text-xl font-bold break-words text-[var(--foreground)]">
                    {data.fullName}
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
                    {[data.position, data.department]
                      .filter(Boolean)
                      .join(" · ") || "Casino Plus employee"}
                  </p>
                </div>
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailItem
                  icon={<IconId />}
                  label="Employee ID"
                  value={data.employeeId}
                />
                <DetailItem
                  icon={<IconCalendar />}
                  label="Registered"
                  value={formatDateTime(data.createdAt)}
                />
                <DetailItem
                  icon={<IconUser />}
                  label="Department"
                  value={data.department}
                />
                <DetailItem
                  icon={<IconUser />}
                  label="Position"
                  value={data.position}
                />
              </dl>

              <div className="flex items-center gap-4 rounded-[var(--primitive-radius-surface)] border border-dashed border-[var(--border-strong)] bg-[var(--muted)]/50 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.qrCodeDataUrl}
                  alt={`Verification QR code for raffle entry ${data.raffleNo}`}
                  className="size-20 shrink-0 rounded-[var(--primitive-radius-control)] bg-white p-1 ring-1 ring-black/10"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--foreground)]">
                    <IconQrcode className="size-4 text-[var(--brand-red)]" />
                    Verification QR
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[var(--muted-foreground)]">
                    This QR is printed on the ticket. Scanning it opens the
                    read-only verification page for raffle entry #
                    {data.raffleNo}.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </DialogBody>

        {data ? (
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button
              onClick={() => onReprint(data)}
              leftIcon={<IconPrinter aria-hidden="true" />}
            >
              Reprint ticket
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
