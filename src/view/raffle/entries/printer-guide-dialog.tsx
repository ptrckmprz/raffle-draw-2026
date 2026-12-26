"use client";

import { IconCircleCheck, IconInfoCircle, IconKeyboard } from "@tabler/icons-react";

import { Alert } from "@/components/wensity/alert";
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

type PrinterGuideDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const STEPS = [
  {
    title: "Choose the printer in Windows",
    description:
      "Open Settings → Bluetooth & devices → Printers & scanners, select the raffle printer, and choose Set as default.",
  },
  {
    title: "Turn off automatic default switching",
    description:
      "Disable “Let Windows manage my default printer” so Windows keeps the same printer selected throughout the event.",
  },
  {
    title: "Set the printer's paper size",
    description:
      "In the printer's Printing preferences, select the roll paper size used by the raffle ticket. The ticket prints at 78 × 160 mm.",
  },
  {
    title: "Open the app with kiosk printing",
    description:
      "Use the Chrome shortcut that includes --kiosk-printing. Every scan then prints silently to the default printer without showing a dialog.",
  },
];

export function PrinterGuideDialog({
  open,
  onOpenChange,
}: PrinterGuideDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        variant="form"
        accessibilityTitle="Default printer setup"
      >
        <DialogHeader>
          <DialogTitle>Default printer setup</DialogTitle>
          <DialogDescription>
            This app prints silently to the Windows default printer on this PC.
            It does not need a print agent or PDF software.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="max-h-[calc(100dvh-16rem)] space-y-4 overflow-y-auto">
          <ol className="space-y-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-red-soft)] text-xs font-bold text-[var(--brand-red)]">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--foreground)]">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-5 text-[var(--muted-foreground)]">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--muted)] p-3">
            <p className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
              <IconKeyboard className="size-4 text-[var(--muted-foreground)]" />
              Windows Chrome shortcut
            </p>
            <code className="mt-2 block break-all font-mono text-[11px] leading-5 text-[var(--foreground)]">
              {String.raw`"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing --user-data-dir="C:\raffle-kiosk" http://<server-ip>:3000`}
            </code>
          </div>

          <Alert
            variant="info"
            title="What happens after a scan"
            description="The entry is saved first, then the browser sends the ticket to the default printer. Use Reprint ticket if a ticket does not come out."
            icon={<IconInfoCircle />}
          />

          <p className="flex gap-2 text-xs leading-5 text-[var(--muted-foreground)]">
            <IconCircleCheck className="mt-0.5 size-4 shrink-0 text-[var(--primitive-success)]" />
            Without --kiosk-printing, Chrome still prints but shows the normal
            print dialog first. The browser cannot confirm that paper physically
            came out of the printer.
          </p>
        </DialogBody>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
