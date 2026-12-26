"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { RaffleEntryDetail } from "@/types/entry";

export type PrintStatus = "idle" | "preparing" | "sent" | "error";

type PrintJob = {
  entry: RaffleEntryDetail;
  token: number;
};

const PRINT_ROOT_ID = "ticket-print-root";
const IMAGE_WAIT_TIMEOUT_MS = 2_500;

function waitForImage(image: HTMLImageElement): Promise<void> {
  if (image.complete) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) {
        return;
      }

      settled = true;
      image.removeEventListener("load", finish);
      image.removeEventListener("error", finish);
      resolve();
    };

    image.addEventListener("load", finish, { once: true });
    image.addEventListener("error", finish, { once: true });
    window.setTimeout(finish, IMAGE_WAIT_TIMEOUT_MS);
  });
}

async function waitForPrintAssets(): Promise<void> {
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });

  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>(`#${PRINT_ROOT_ID} img`),
  );

  await Promise.all(images.map(waitForImage));
}

/**
 * Renders a print-only ticket (through the returned printJob) and sends the
 * browser's print job to the Windows default printer when Chrome is running
 * with --kiosk-printing. Without that flag Chrome shows its print dialog.
 */
export function useTicketPrint() {
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [printStatus, setPrintStatus] = useState<PrintStatus>("idle");
  const tokenRef = useRef(0);

  const printTicket = useCallback((entry: RaffleEntryDetail) => {
    tokenRef.current += 1;
    setPrintStatus("preparing");
    setPrintJob({ entry, token: tokenRef.current });
  }, []);

  const resetPrintStatus = useCallback(() => {
    setPrintStatus("idle");
  }, []);

  useEffect(() => {
    if (!printJob) {
      return;
    }

    let cancelled = false;

    async function runPrint() {
      try {
        await waitForPrintAssets();

        if (cancelled) {
          return;
        }

        window.print();

        if (!cancelled) {
          setPrintStatus("sent");
        }
      } catch (error) {
        console.error("Unable to start printing:", error);

        if (!cancelled) {
          setPrintStatus("error");
        }
      }
    }

    void runPrint();

    return () => {
      cancelled = true;
    };
  }, [printJob]);

  return {
    printJob,
    printStatus,
    printTicket,
    resetPrintStatus,
  };
}
