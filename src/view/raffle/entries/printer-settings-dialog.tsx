"use client";

import { useState } from "react";
import {
  IconCheck,
  IconPencil,
  IconPlus,
  IconPrinter,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/wensity/dialog";
import { useCreatePrinter } from "@/hooks/printers/mutations/useCreatePrinter";
import { useDeletePrinter } from "@/hooks/printers/mutations/useDeletePrinter";
import { useUpdatePrinter } from "@/hooks/printers/mutations/useUpdatePrinter";
import { usePrinters } from "@/hooks/printers/queries/usePrinters";
import { cn } from "@/lib/utils";
import type { RafflePrinter } from "@/types/printer";

const INPUT_CLASS =
  "h-[var(--primitive-control-height-md)] w-full rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--primitive-field-face)] px-3 text-sm text-[var(--foreground)] shadow-[var(--primitive-shadow-drop)] outline-none transition placeholder:text-[var(--primitive-text-placeholder)] focus:border-[var(--border-strong)] focus:ring-2 focus:ring-[var(--primitive-ring)]/25";

type PrinterSettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function PrinterSettingsDialog({
  open,
  onOpenChange,
}: PrinterSettingsDialogProps) {
  const printersQuery = usePrinters();
  const createPrinter = useCreatePrinter();
  const updatePrinter = useUpdatePrinter();
  const deletePrinter = useDeletePrinter();

  const [nameInput, setNameInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [rowError, setRowError] = useState<string | null>(null);

  const printers = printersQuery.data?.printers ?? [];
  const isRowBusy = updatePrinter.isPending || deletePrinter.isPending;

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = nameInput.trim();

    if (!name) {
      setFormError("Printer name is required.");
      return;
    }

    setFormError(null);

    try {
      await createPrinter.mutateAsync({ name });
      setNameInput("");
    } catch (error) {
      setFormError(errorMessage(error, "Unable to add the printer."));
    }
  }

  async function handleSetActive(printer: RafflePrinter) {
    setRowError(null);

    try {
      await updatePrinter.mutateAsync({
        id: printer.id,
        input: { isActive: true },
      });
    } catch (error) {
      setRowError(errorMessage(error, "Unable to change the active printer."));
    }
  }

  function startRename(printer: RafflePrinter) {
    setRowError(null);
    setEditingId(printer.id);
    setEditingName(printer.name);
  }

  function cancelRename() {
    setEditingId(null);
    setEditingName("");
  }

  async function saveRename(printer: RafflePrinter) {
    const name = editingName.trim();

    if (!name) {
      setRowError("Printer name is required.");
      return;
    }

    if (name === printer.name) {
      cancelRename();
      return;
    }

    setRowError(null);

    try {
      await updatePrinter.mutateAsync({ id: printer.id, input: { name } });
      cancelRename();
    } catch (error) {
      setRowError(errorMessage(error, "Unable to rename the printer."));
    }
  }

  async function handleRemove(printer: RafflePrinter) {
    setRowError(null);

    try {
      await deletePrinter.mutateAsync(printer.id);
    } catch (error) {
      setRowError(errorMessage(error, "Unable to remove the printer."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="form"
        accessibilityTitle="Printer settings"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>Printers</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <form onSubmit={handleAdd} className="space-y-2">
            <label
              htmlFor="printer-name"
              className="block text-xs font-semibold text-[var(--foreground)]"
            >
              Printer name
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="printer-name"
                type="text"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                placeholder="Tysso Thermal Receipt Printer"
                autoComplete="off"
                spellCheck={false}
                maxLength={255}
                className={INPUT_CLASS}
              />
              <Button
                type="submit"
                loading={createPrinter.isPending}
                leftIcon={
                  createPrinter.isPending ? undefined : (
                    <IconPlus aria-hidden="true" />
                  )
                }
              >
                Add printer
              </Button>
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">
              Use the exact name from Windows Printers &amp; scanners.
            </p>
            {formError ? (
              <Alert
                variant="error"
                title="Could not add printer"
                description={formError}
              />
            ) : null}
          </form>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Saved printers
            </h3>

            {rowError ? (
              <Alert
                variant="error"
                title="Printer change failed"
                description={rowError}
                onDismiss={() => setRowError(null)}
              />
            ) : null}

            {printersQuery.isPending ? (
              <div className="flex items-center justify-center gap-2 rounded-[var(--primitive-radius-control)] border border-[var(--border)] px-3 py-6 text-sm text-[var(--muted-foreground)]">
                <span className="size-4 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--brand-red)]" />
                Loading printers…
              </div>
            ) : printersQuery.isError ? (
              <Alert
                variant="error"
                title="Could not load printers"
                description={errorMessage(
                  printersQuery.error,
                  "Unable to load printers.",
                )}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void printersQuery.refetch()}
                    leftIcon={<IconRefresh aria-hidden="true" />}
                  >
                    Retry
                  </Button>
                }
              />
            ) : printers.length === 0 ? (
              <div className="rounded-[var(--primitive-radius-control)] border border-dashed border-[var(--border)] px-4 py-6 text-center">
                <IconPrinter className="mx-auto size-6 text-[var(--muted-foreground)]" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">
                  No printers saved yet
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {printers.map((printer) => {
                  const isEditing = editingId === printer.id;
                  const isActive = printer.isActive;
                  const isThisUpdating =
                    updatePrinter.isPending &&
                    updatePrinter.variables?.id === printer.id;
                  const isThisDeleting =
                    deletePrinter.isPending &&
                    deletePrinter.variables === printer.id;

                  return (
                    <li
                      key={printer.id}
                      className={cn(
                        "rounded-[var(--primitive-radius-control)] border px-3 py-2.5 transition-colors",
                        isActive
                          ? "border-[var(--brand-red)]/40 bg-[var(--brand-red-soft)]/60"
                          : "border-[var(--border)] bg-[var(--surface)]",
                      )}
                    >
                      {isEditing ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                            maxLength={255}
                            autoComplete="off"
                            spellCheck={false}
                            aria-label={`Rename printer ${printer.name}`}
                            className={cn(INPUT_CLASS, "h-9 flex-1")}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                void saveRename(printer);
                              } else if (event.key === "Escape") {
                                cancelRename();
                              }
                            }}
                          />
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              loading={isThisUpdating}
                              onClick={() => void saveRename(printer)}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={cancelRename}
                              disabled={isThisUpdating}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm font-semibold text-[var(--foreground)]">
                              {printer.name}
                            </p>
                            {isActive ? (
                              <Badge variant="success" dot className="mt-1">
                                Active
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1">
                            {!isActive ? (
                              <Button
                                size="sm"
                                variant="outline"
                                loading={isThisUpdating}
                                disabled={isRowBusy}
                                onClick={() => void handleSetActive(printer)}
                                leftIcon={
                                  isThisUpdating ? undefined : (
                                    <IconCheck aria-hidden="true" />
                                  )
                                }
                              >
                                Set active
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Rename printer ${printer.name}`}
                              disabled={isRowBusy}
                              onClick={() => startRename(printer)}
                              leftIcon={<IconPencil aria-hidden="true" />}
                            >
                              <span className="hidden sm:inline">Rename</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Remove printer ${printer.name}`}
                              disabled={isRowBusy}
                              loading={isThisDeleting}
                              onClick={() => void handleRemove(printer)}
                              leftIcon={
                                isThisDeleting ? undefined : (
                                  <IconTrash aria-hidden="true" />
                                )
                              }
                              className="text-[var(--primitive-destructive)] hover:text-[var(--primitive-destructive)]"
                            >
                              <span className="hidden sm:inline">Remove</span>
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
