"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconArrowLeft,
  IconRefresh,
  IconTicket,
  IconUser,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card } from "@/components/wensity/card";
import { EmptyState } from "@/components/wensity/empty-state";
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
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-xs font-medium text-[var(--muted-foreground)]">
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm font-semibold break-words text-[var(--foreground)]">
        {value || "—"}
      </dd>
    </div>
  );
}

function VerifiedEntryCard({ entry }: { entry: RaffleEntryDetail }) {
  return (
    <Card className="overflow-hidden">
      <div className="p-6 sm:p-8">
        <div className="flex justify-center">
          <Badge variant="success" dot>
            Verified raffle entry
          </Badge>
        </div>

        <div className="mt-5 flex flex-col items-center text-center">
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
        </div>

        <dl className="mt-6 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          <DetailRow label="Employee ID" value={entry.employeeId} />
          <DetailRow label="Department" value={entry.department} />
          <DetailRow label="Position" value={entry.position} />
          <DetailRow
            label="Registered"
            value={formatDateTime(entry.createdAt)}
          />
        </dl>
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
        <EmptyState
          icon={<IconTicket className="size-8 text-[var(--muted-foreground)]" />}
          title="Invalid verification link"
        />
      </VerificationShell>
    );
  }

  if (isPending) {
    return (
      <VerificationShell>
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <span className="size-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
          <p className="text-sm text-[var(--muted-foreground)]">
            Verifying raffle entry…
          </p>
        </div>
      </VerificationShell>
    );
  }

  if (isError || !data) {
    const isNotFound =
      error instanceof FetchJsonError && error.status === 404;

    return (
      <VerificationShell>
        {isNotFound ? (
          <EmptyState
            icon={
              <IconTicket className="size-8 text-[var(--muted-foreground)]" />
            }
            title="Entry not found"
          />
        ) : (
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
                  isFetching ? undefined : <IconRefresh aria-hidden="true" />
                }
              >
                Retry
              </Button>
            }
          />
        )}
      </VerificationShell>
    );
  }

  return (
    <VerificationShell>
      <VerifiedEntryCard entry={data} />
    </VerificationShell>
  );
}
