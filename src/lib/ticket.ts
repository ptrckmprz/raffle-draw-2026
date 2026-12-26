import "server-only";

import QRCode from "qrcode";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/**
 * Required base address for ticket QR links: `${APP_URL}/verify/${entryId}`.
 * No fallback: the app fails instead of guessing from the request origin.
 */
export function resolveAppUrl(): string {
  const configured = process.env.APP_URL?.trim();

  if (!configured) {
    throw new Error("APP_URL is not configured.");
  }

  return trimTrailingSlash(configured);
}

export async function buildQrCodeDataUrl(
  entryId: number,
  appUrl: string,
): Promise<string> {
  return QRCode.toDataURL(`${appUrl}/verify/${entryId}`, {
    type: "image/png",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 480,
  });
}
