"use client";

import Image from "next/image";
import { useState } from "react";
import {
  IconChevronDown,
  IconChevronRight,
  IconFileSpreadsheet,
  IconPrinter,
  IconRefresh,
  IconSearch,
  IconTicket,
  IconUsers,
  IconX,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Button, buttonSurface, buttonVariants } from "@/components/wensity/button";
import {
  EmptyState,
  EmptyStateIllustration,
} from "@/components/wensity/empty-state";
import { Pagination } from "@/components/wensity/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/wensity/table";
import { useRegisterEntry } from "@/hooks/entries/mutations/useRegisterEntry";
import { useEntries } from "@/hooks/entries/queries/useEntries";
import { usePrinters } from "@/hooks/printers/queries/usePrinters";
import type { RaffleEntryDetail } from "@/types/entry";
import { formatEntryDate, formatEntryTime } from "@/utils/format-date";
import type { EntrySortField, SortOrder } from "@/validations/entry";

import { EntryDetailsDialog } from "./entry-details-dialog";
import { PrinterSettingsDialog } from "./printer-settings-dialog";
import {
  TicketDialog,
  type TicketDialogMode,
  type TicketDialogState,
} from "./ticket-dialog";
import { useDebouncedValue } from "./use-debounced-value";
import { useKeyboardScan } from "./use-keyboard-scan";
import { useTicketPrint } from "./use-ticket-print";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

export function EntriesView() {
  const [scanError, setScanError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<EntrySortField>("createdAt");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [ticket, setTicket] = useState<TicketDialogState | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null);
  const [printerSettingsOpen, setPrinterSettingsOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(
    searchInput.trim(),
    SEARCH_DEBOUNCE_MS,
  );

  const registerEntry = useRegisterEntry();
  const printersQuery = usePrinters();
  const activePrinter = printersQuery.data?.activePrinter ?? null;
  const {
    printStatus,
    printError,
    printedPrinterName,
    printTicket,
    resetPrintStatus,
  } = useTicketPrint();

  const entriesQuery = useEntries({
    search: debouncedSearch,
    page,
    pageSize: PAGE_SIZE,
    sort,
    order,
  });

  const entries = entriesQuery.data?.items ?? [];
  const total = entriesQuery.data?.total ?? 0;
  const totalPages = entriesQuery.data?.totalPages ?? 1;
  const currentPage = entriesQuery.data?.page ?? page;
  const isInitialLoading = entriesQuery.isPending;
  const isRefreshing = entriesQuery.isFetching && !entriesQuery.isPending;
  const entriesError = entriesQuery.isError
    ? entriesQuery.error instanceof Error
      ? entriesQuery.error.message
      : "Unable to load raffle entries."
    : null;

  const isScanLocked = registerEntry.isPending || printStatus === "preparing";

  const rangeStart = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, total);
  const exportHref = `/api/entries/export${
    debouncedSearch
      ? `?search=${encodeURIComponent(debouncedSearch)}`
      : ""
  }`;

  async function handleScan(rawRfid: string) {
    const rfid = rawRfid.trim();

    if (!rfid || isScanLocked) {
      return;
    }

    setScanError(null);

    try {
      const result = await registerEntry.mutateAsync({ rfid });
      const mode: TicketDialogMode = result.alreadyRegistered
        ? "duplicate"
        : "new";

      if (result.alreadyRegistered) {
        resetPrintStatus();
      } else {
        printTicket(result.entry);
      }

      setTicket({ entry: result.entry, mode });
    } catch (error) {
      setScanError(
        error instanceof Error
          ? error.message
          : "Unable to register this RFID card.",
      );
    }
  }

  useKeyboardScan({
    enabled:
      ticket === null &&
      selectedEntryId === null &&
      !printerSettingsOpen &&
      !isScanLocked,
    onScan: (code) => {
      void handleScan(code);
    },
  });

  function handleCloseTicket() {
    if (printStatus === "preparing") {
      return;
    }

    setTicket(null);
    resetPrintStatus();
  }

  function handleTicketReprint() {
    if (ticket) {
      printTicket(ticket.entry);
    }
  }

  function handleReprintFromDetails(entry: RaffleEntryDetail) {
    setSelectedEntryId(null);
    setTicket({ entry, mode: "reprint" });
    printTicket(entry);
  }

  function handleSort(field: EntrySortField) {
    if (sort === field) {
      setOrder((previous) => (previous === "asc" ? "desc" : "asc"));
    } else {
      setSort(field);
      setOrder(field === "createdAt" ? "desc" : "asc");
    }

    setPage(1);
  }

  function clearSearch() {
    setSearchInput("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(1100px_480px_at_50%_-8%,rgba(216,31,42,0.08),transparent_65%)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--background)_88%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/cp_logo.png"
              alt="Casino Plus"
              width={709}
              height={244}
              priority
              className="h-9 w-auto shrink-0 sm:h-10"
            />
            <div className="hidden h-8 w-px bg-[var(--border-strong)] sm:block" />
            <div className="min-w-0">
              <p className="truncate font-[family-name:var(--font-display)] text-xl leading-none tracking-[0.055em] text-[var(--foreground)] sm:text-2xl">
                Raffle Draw 2026
              </p>
              <p className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted-foreground)] sm:block">
                Employee registration
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPrinterSettingsOpen(true)}
            leftIcon={<IconPrinter aria-hidden="true" />}
            rightIcon={<IconChevronDown aria-hidden="true" />}
            className="min-w-0 max-w-[60%] sm:max-w-xs"
            aria-label="Printer settings"
          >
            <span className="min-w-0 truncate">
              <span className="hidden md:inline">Printer: </span>
              {printersQuery.isPending
                ? "Loading…"
                : printersQuery.isError
                  ? "Printer settings unavailable"
                  : (activePrinter?.name ?? "No printer selected")}
            </span>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="space-y-6">
          <section aria-label="Tap employee ID to register" className="space-y-3 px-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h1 className="font-[family-name:var(--font-display)] text-4xl leading-[0.95] tracking-[0.035em] text-[var(--foreground)] sm:text-6xl">
                Tap Employee&apos;s ID to{" "}
                <span className="text-[var(--brand-red)]">Register</span>
              </h1>

              {isScanLocked ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-2 self-start pb-1 text-xs font-medium text-[var(--muted-foreground)] sm:self-auto"
                >
                  <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
                  Registering…
                </span>
              ) : null}
            </div>

            {scanError ? (
              <Alert
                variant="error"
                title="Entry not registered"
                description={scanError}
                onDismiss={() => setScanError(null)}
              />
            ) : null}
          </section>

          <section aria-label="Raffle entries" className="space-y-4">
            <div className="flex flex-col gap-4 rounded-[calc(var(--primitive-radius-surface)*1.1)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--primitive-shadow-raised)] sm:p-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative w-full sm:max-w-sm">
                  <IconSearch
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted-foreground)]"
                  />
                  <label htmlFor="entries-search" className="sr-only">
                    Search raffle entries
                  </label>
                  <input
                    id="entries-search"
                    type="text"
                    inputMode="search"
                    value={searchInput}
                    onChange={(event) => {
                      setSearchInput(event.target.value);
                      setPage(1);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.currentTarget.blur();
                      }
                    }}
                    placeholder="Search name, ID, department, or raffle no."
                    autoComplete="off"
                    spellCheck={false}
                    className="h-[var(--primitive-control-height-md)] w-full rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--primitive-field-face)] pl-9 pr-9 text-sm text-[var(--foreground)] shadow-[var(--primitive-shadow-drop)] outline-none transition placeholder:text-[var(--primitive-text-placeholder)] focus:border-[var(--border-strong)] focus:ring-2 focus:ring-[var(--primitive-ring)]/25"
                  />
                  {searchInput ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-[var(--primitive-radius-control-sm)] text-[var(--muted-foreground)] transition-colors hover:bg-[var(--primitive-surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primitive-ring)]"
                    >
                      <IconX className="size-3.5" />
                    </button>
                  ) : null}
                </div>

                <p className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                  <IconUsers
                    aria-hidden="true"
                    className="size-4 text-[var(--muted-foreground)]"
                  />
                  <span className="font-semibold tabular-nums text-[var(--foreground)]">
                    {total.toLocaleString()}
                  </span>
                  {total === 1 ? "entry" : "entries"}
                  {debouncedSearch ? " found" : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--muted)] px-3 text-[11px] font-medium text-[var(--muted-foreground)]"
                  title="The list refreshes automatically every 5 seconds while this tab is visible."
                >
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-50" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                  </span>
                  Auto-refresh · 5s
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  loading={isRefreshing}
                  onClick={() => void entriesQuery.refetch()}
                  leftIcon={
                    isRefreshing ? undefined : (
                      <IconRefresh aria-hidden="true" />
                    )
                  }
                >
                  Refresh
                </Button>

                <a
                  href={exportHref}
                  download
                  data-surface={buttonSurface.outline}
                  aria-disabled={total === 0 || undefined}
                  onClick={(event) => {
                    if (total === 0) {
                      event.preventDefault();
                    }
                  }}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className:
                      total === 0 ? "pointer-events-none opacity-45" : undefined,
                  })}
                >
                  <IconFileSpreadsheet aria-hidden="true" />
                  <span>Export Excel</span>
                </a>
              </div>
            </div>

            {entriesError && entries.length > 0 ? (
              <Alert
                variant="error"
                title="Could not refresh the list"
                description={`${entriesError} Showing the last loaded entries.`}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    loading={isRefreshing}
                    onClick={() => void entriesQuery.refetch()}
                  >
                    Retry
                  </Button>
                }
              />
            ) : null}

            {entriesError && entries.length === 0 ? (
              <div className="rounded-[calc(var(--primitive-radius-surface)*1.1)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--primitive-shadow-raised)] sm:p-5">
                <Alert
                  variant="error"
                  title="Unable to load raffle entries"
                  description={entriesError}
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      loading={entriesQuery.isFetching}
                      onClick={() => void entriesQuery.refetch()}
                    >
                      Try again
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <Table
                  density="comfortable"
                  stickyHeader
                  className="max-h-[min(64vh,680px)] min-h-[320px]"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead
                        sortable
                        sortDirection={sort === "raffleNo" ? order : null}
                        onSort={() => handleSort("raffleNo")}
                        className="w-[148px]"
                      >
                        Raffle no.
                      </TableHead>
                      <TableHead
                        sortable
                        sortDirection={sort === "fullName" ? order : null}
                        onSort={() => handleSort("fullName")}
                      >
                        Employee
                      </TableHead>
                      <TableHead
                        sortable
                        sortDirection={sort === "department" ? order : null}
                        onSort={() => handleSort("department")}
                        className="hidden md:table-cell"
                      >
                        Department
                      </TableHead>
                      <TableHead className="hidden xl:table-cell">
                        Position
                      </TableHead>
                      <TableHead
                        sortable
                        sortDirection={sort === "createdAt" ? order : null}
                        onSort={() => handleSort("createdAt")}
                        className="w-[172px]"
                      >
                        Registered
                      </TableHead>
                      <TableHead className="w-16">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {isInitialLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-64 text-center">
                          <div className="flex flex-col items-center justify-center gap-3 py-6">
                            <span className="size-7 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
                            <p className="text-sm text-[var(--muted-foreground)]">
                              Loading raffle entries…
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : entries.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-2">
                          <EmptyState
                            icon={
                              <EmptyStateIllustration>
                                <IconTicket className="size-8" stroke={1.5} />
                              </EmptyStateIllustration>
                            }
                            title={
                              debouncedSearch
                                ? "No entries match your search"
                                : "No raffle entries yet"
                            }
                            description={
                              debouncedSearch
                                ? `Nothing matched “${debouncedSearch}”. Try a name, employee ID, department, or raffle number.`
                                : "Tap an employee's ID to register the first entry and print its ticket."
                            }
                            action={
                              debouncedSearch ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={clearSearch}
                                >
                                  Clear search
                                </Button>
                              ) : undefined
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ) : (
                      entries.map((entry) => (
                        <TableRow
                          key={entry.id}
                          onClick={() => setSelectedEntryId(entry.id)}
                          className="group cursor-pointer"
                        >
                          <TableCell>
                            <span className="inline-flex items-center rounded-[var(--primitive-radius-control-sm)] border border-dashed border-[var(--brand-red)]/35 bg-[var(--brand-red-soft)] px-2.5 py-1 font-[family-name:var(--font-display)] text-2xl leading-none tracking-[0.06em] text-[var(--brand-red)]">
                              #{entry.raffleNo}
                            </span>
                          </TableCell>

                          <TableCell>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold break-words text-[var(--foreground)]">
                                {entry.fullName}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                                ID {entry.employeeId}
                                {entry.department ? (
                                  <span className="md:hidden">
                                    {" "}
                                    · {entry.department}
                                  </span>
                                ) : null}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell className="hidden md:table-cell">
                            <span className="text-sm text-[var(--primitive-text-secondary)]">
                              {entry.department || "—"}
                            </span>
                          </TableCell>

                          <TableCell className="hidden xl:table-cell">
                            <span className="text-sm text-[var(--primitive-text-secondary)]">
                              {entry.position || "—"}
                            </span>
                          </TableCell>

                          <TableCell>
                            <div className="text-sm font-medium tabular-nums text-[var(--foreground)]">
                              {formatEntryDate(entry.createdAt)}
                            </div>
                            <div className="mt-0.5 text-xs tabular-nums text-[var(--muted-foreground)]">
                              {formatEntryTime(entry.createdAt)}
                            </div>
                          </TableCell>

                          <TableCell className="text-right">
                            <button
                              type="button"
                              aria-label={`View raffle entry ${entry.raffleNo} for ${entry.fullName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setSelectedEntryId(entry.id);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-[var(--primitive-radius-control-sm)] px-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--primitive-surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primitive-ring)]"
                            >
                              View
                              <IconChevronRight
                                aria-hidden="true"
                                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                              />
                            </button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Showing{" "}
                    <span className="font-semibold tabular-nums text-[var(--foreground)]">
                      {rangeStart}–{rangeEnd}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold tabular-nums text-[var(--foreground)]">
                      {total.toLocaleString()}
                    </span>{" "}
                    {total === 1 ? "entry" : "entries"}
                    {isRefreshing && !isInitialLoading ? " · Updating…" : ""}
                  </p>

                  {totalPages > 1 ? (
                    <Pagination
                      variant="with-first-last"
                      size="sm"
                      page={currentPage}
                      totalPages={totalPages}
                      onPageChange={setPage}
                    />
                  ) : null}
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-7xl px-4 pb-6 text-center text-[11px] text-[var(--muted-foreground)] sm:px-6 lg:px-8">
        Casino Plus · Raffle Draw 2026 · Internal use
      </footer>

      <TicketDialog
        ticket={ticket}
        printStatus={printStatus}
        printError={printError}
        printedPrinterName={printedPrinterName}
        printerName={activePrinter?.name ?? null}
        onClose={handleCloseTicket}
        onReprint={handleTicketReprint}
      />

      <EntryDetailsDialog
        entryId={selectedEntryId}
        onClose={() => setSelectedEntryId(null)}
        onReprint={handleReprintFromDetails}
      />

      <PrinterSettingsDialog
        open={printerSettingsOpen}
        onOpenChange={setPrinterSettingsOpen}
      />
    </div>
  );
}
