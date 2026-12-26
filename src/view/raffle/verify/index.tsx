"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconArrowLeft,
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconCircleCheck,
  IconId,
  IconRefresh,
  IconTicket,
  IconUser,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card } from "@/components/wensity/card";
import {
  EmptyState,
  EmptyStateIllustration,
} from "@/components/wensity/empty-state";
import { useEntry } from "@/hooks/entries/queries/useEntry";
import { FetchJsonError } from "@/lib/fetch-json";
import type { RaffleEntryDetail } from "@/types/entry";
import { formatDateTime } from "@/utils/format-date";

function parseEntryId(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) {
    return null;
  }

  const id = Number(raw);

  return Number.isSafeInteger(id) ? id : null;
}

function initialsFor(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function VerificationShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(900px_420px_at_50%_-8%,rgba(216,31,42,0.09),transparent_65%)]">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Image
          src="/cp_logo.png"
          alt="Casino Plus"
          width={709}
          height={244}
          priority
          className="h-9 w-auto sm:h-10"
        />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-[var(--primitive-radius-control-sm)] px-2 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--primitive-surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primitive-ring)]"
        >
          <IconArrowLeft aria-hidden="true" className="size-3.5" />
          Raffle dashboard
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-10 sm:items-center sm:px-6">
        <div className="w-full max-w-xl space-y-4">{children}</div>
      </main>

      <footer className="px-4 pb-6 text-center text-[11px] text-[var(--muted-foreground)]">
        Casino Plus · Raffle Draw 2026 · Entry verification
      </footer>
    </div>
  );
}

function DetailField({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--muted)]/50 p-3.5">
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

function VerifiedEntryCard({ entry }: { entry: RaffleEntryDetail }) {
  return (
    <Card className="overflow-hidden">
      <div className="h-1.5 w-full bg-[linear-gradient(90deg,var(--brand-red),var(--brand-gold))]" />
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="success" dot>
            Verified raffle entry
          </Badge>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
            Official record
          </span>
        </div>

        <div className="mt-6 flex flex-col items-center text-center">
          {entry.photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={entry.photoDataUrl}
              alt={entry.fullName}
              className="size-24 rounded-[var(--primitive-radius-surface)] object-cover ring-1 ring-black/10"
            />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-[var(--primitive-radius-surface)] bg-[var(--brand-red-soft)] font-[family-name:var(--font-display)] text-4xl text-[var(--brand-red)]">
              {initialsFor(entry.fullName) || <IconUser className="size-9" />}
            </div>
          )}

          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            Raffle number
          </p>
          <p className="font-[family-name:var(--font-display)] text-[76px] leading-[0.9] tracking-[0.05em] text-[var(--brand-red)]">
            #{entry.raffleNo}
          </p>
          <h1 className="mt-3 text-2xl font-bold break-words text-[var(--foreground)]">
            {entry.fullName}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {[entry.position, entry.department].filter(Boolean).join(" · ") ||
              "Casino Plus employee"}
          </p>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <DetailField
            icon={<IconId />}
            label="Employee ID"
            value={entry.employeeId}
          />
          <DetailField
            icon={<IconCalendar />}
            label="Registered"
            value={formatDateTime(entry.createdAt)}
          />
          <DetailField
            icon={<IconBuilding />}
            label="Department"
            value={entry.department}
          />
          <DetailField
            icon={<IconBriefcase />}
            label="Position"
            value={entry.position}
          />
        </dl>

        <Alert
          className="mt-6"
          variant="success"
          title="Entry is officially registered"
          description="This employee is joined in the Casino Plus Raffle Draw 2026. Keep the printed ticket for the draw."
          icon={<IconCircleCheck />}
        />
      </div>
    </Card>
  );
}

export function EntryVerificationView({ entryId }: { entryId: string }) {
  const numericId = parseEntryId(entryId);
  const { data, isPending, isError, error, refetch, isFetching } =
    useEntry(numericId);

  if (numericId === null) {
    return (
      <VerificationShell>
        <Card>
          <EmptyState
            className="py-12"
            icon={
              <EmptyStateIllustration>
                <IconTicket className="size-8" stroke={1.5} />
              </EmptyStateIllustration>
            }
            title="Invalid verification link"
            description="This link does not contain a valid raffle entry number. Scan the QR code printed on the ticket again."
          />
        </Card>
      </VerificationShell>
    );
  }

  if (isPending) {
    return (
      <VerificationShell>
        <Card>
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
            <span className="size-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
            <p className="text-sm text-[var(--muted-foreground)]">
              Verifying raffle entry…
            </p>
          </div>
        </Card>
      </VerificationShell>
    );
  }

  if (isError || !data) {
    const isNotFound =
      error instanceof FetchJsonError && error.status === 404;

    return (
      <VerificationShell>
        <Card>
          {isNotFound ? (
            <EmptyState
              className="py-12"
              icon={
                <EmptyStateIllustration>
                  <IconTicket className="size-8" stroke={1.5} />
                </EmptyStateIllustration>
              }
              title="Entry not found"
              description="This QR code does not match a registered raffle entry. Ask the registration desk to check the ticket."
            />
          ) : (
            <div className="p-5 sm:p-6">
              <Alert
                variant="error"
                title="Unable to verify this entry"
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
                    leftIcon={
                      isFetching ? undefined : (
                        <IconRefresh aria-hidden="true" />
                      )
                    }
                  >
                    Retry
                  </Button>
                }
              />
            </div>
          )}
        </Card>
      </VerificationShell>
    );
  }

  return (
    <VerificationShell>
      <VerifiedEntryCard entry={data} />
      <p className="text-center text-xs text-[var(--muted-foreground)]">
        Scanned from a printed raffle ticket · Verification is read-only
      </p>
    </VerificationShell>
  );
}
