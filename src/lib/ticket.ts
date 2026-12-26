import "server-only";

import type { NextRequest } from "next/server";
import QRCode from "qrcode";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function resolveAppUrl(request: NextRequest): string {
  const configured = process.env.APP_URL?.trim();

  if (configured) {
    return trimTrailingSlash(configured);
  }

  return trimTrailingSlash(request.nextUrl.origin);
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
