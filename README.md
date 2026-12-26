# Casino Plus Raffle Draw 2026

Employee raffle registration for Casino Plus: scan an RFID card, save the entry, print the ticket to the Windows default printer, search the entry list, and verify printed tickets by QR code.

## Features

- RFID scan-and-register on `/` with immediate ticket printing — staff just tap the employee ID; no input needs to be selected or clicked
- Global keyboard-wedge capture that pauses while dialogs are open and leaves normal typing in the search box untouched
- Duplicate-registration protection; repeated scans open the existing ticket instead of creating another entry
- Searchable, sortable, paginated entry list
- Auto-refreshing list every 5 seconds plus a manual **Refresh** button
- Printable 78 × 160 mm ticket with QR verification code
- Read-only QR verification page at `/verify/[id]`
- Excel export of the current search results
- Agentless silent printing through Chrome kiosk printing to the Windows default printer
- Standalone Next.js production build for a small Linux deployment

## Stack

- Next.js 16 App Router, React 19, TypeScript strict mode
- Tailwind CSS 4 with the Wensity component system (`src/components/wensity/`)
- TanStack Query v5 for client data, Zod for request validation
- `mysql2/promise` for EMS (read-only) and the raffle database
- `qrcode` for ticket QR codes and `exceljs` for exports
- No Prisma and no server-side printing dependency

## Project structure

`src/` follows the ten-folder architecture from `AGENTS.md`:

```text
src/
├── app/                 # Pages and API route handlers
├── components/wensity/  # Wensity design system primitives
├── contexts/
├── hooks/entries/       # TanStack queries and mutations
├── lib/                 # DB pools, entry service, EMS lookup, QR, Excel
├── providers/           # QueryProvider
├── types/               # Shared DTOs
├── utils/               # Pure formatting helpers
├── validations/         # Zod schemas
└── view/raffle/         # Entry dashboard and verification views
```

## Environment

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

| Variable | Purpose |
| --- | --- |
| `PORT` | App port, used by the server. The example uses `3033`. |
| `DATABASE_URL` | Raffle database URL: `mysql://user:password@host:3306/raffle_draw`. The app writes only to `raffle_entries` here. |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_ROOT`, `DB_PASSWORD` | Fallback raffle database settings used when `DATABASE_URL` is not set. |
| `EMS_DATABASE_URL` | EMS database URL: `mysql://user:password@host:3306/emsdb`. Used only for `SELECT` employee lookups. |
| `APP_URL` | Public URL of the app, used in ticket QR links. Must be reachable by phones on the same network. Falls back to the request origin if omitted. |

URL credentials and database names containing reserved characters must be percent-encoded.

## Database

Apply the schema from `database/1.sql` to the raffle database:

```bash
mysql -h <raffle-db-host> -u <user> -p <raffle-database-name> < database/1.sql
```

This creates the single `raffle_entries` table. The old `tb_draw` table is not used or modified. EMS tables are never written by this app.

## Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3033` (or the `PORT` in your `.env`). On the Windows PC use the server's LAN address, for example `http://192.168.66.214:3033`.

Quality checks:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

## Production — Linux standalone deployment

`next.config.ts` sets `output: "standalone"`. `pnpm build` creates `.next/standalone`, and the `postbuild` script copies `public/` and `.next/static/` into it and removes any `.env` files Next copied so secrets are not shipped.

Deploy `.next/standalone` to the Linux server, then start it with runtime environment variables:

```bash
cd standalone
HOSTNAME=0.0.0.0 PORT=3033 \
  DATABASE_URL='mysql://user:password@raffle-db-host:3306/raffle_draw' \
  EMS_DATABASE_URL='mysql://user:password@ems-db-host:3306/emsdb' \
  APP_URL='http://192.168.66.214:3033' \
  node server.js
```

The server does not need Chrome, CUPS, printer drivers, or any print agent. All printing happens in the browser on the Windows PC.

## Scanning on Windows

The page does not use a visible scan input. It listens for keyboard-wedge input at the window level: when staff tap an employee ID, the scanner types the ID and presses Enter, and the app registers that entry. Scans are paused while a dialog is open, and normal typing in the search box is not treated as a scan. Pressing Enter in the search box leaves the field, so the next tap is captured immediately.

## Printing on the Windows PC

Printing is agentless: the app renders a print-only ticket and calls `window.print()`. Chrome, launched with `--kiosk-printing`, sends it directly to the Windows default printer without a dialog.

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing --user-data-dir="C:\raffle-kiosk" http://192.168.66.214:3033
```

Before the event:

1. Set the raffle printer as the Windows default printer.
2. Turn off **Let Windows manage my default printer**.
3. Set the printer's default paper size to the roll size (ticket layout is 78 × 160 mm).
4. Run the one-time helper from this repo on the Windows PC (PowerShell, no admin required):

   ```bat
   scripts\windows\setup-silent-printing.cmd -AppUrl "http://192.168.66.214:3033"
   ```

   It enables Chrome's `SilentPrintingEnabled` policy for the current user (Chrome 144+), sets `PrintHeaderFooter` to `0` so Chrome's printed date/title and URL/page-number headers and footers are removed, and creates a **Raffle Draw 2026** desktop shortcut with `--kiosk-printing` and a dedicated profile for older Chrome versions.
5. Close every Chrome window and always open the app from the new desktop shortcut.

Chrome's default header/footer (timestamp + page title at the top, URL + page number at the bottom) is a Chrome print setting, not part of the app's ticket markup. Re-run the setup helper if it appears; `chrome://policy` should show `PrintHeaderFooter` as false. When printing manually from the print preview, uncheck **Headers and footers** under **More settings**.

See `print-guide.txt` for the printable instructions.

### If Chrome still shows the Print button

The app calls `window.print()` as soon as the scan is saved. The preview with a **Print** button is Chrome's own dialog; a web page cannot dismiss it. It means silent printing is not active on that PC:

- Chrome was opened from a normal shortcut or an already-running Chrome window instead of the raffle shortcut. Close all Chrome windows and open the **Raffle Draw 2026** desktop shortcut.
- On Chrome 144+, verify `chrome://policy` shows `SilentPrintingEnabled` as true. Re-run the setup helper if it is missing.
- Check `chrome://version` for `--kiosk-printing` if you are using the shortcut on an older Chrome.

If Windows policy changes are not allowed on that PC, the alternative is a local print helper/agent on the Windows machine, which bypasses the browser print dialog entirely.

Limitations:

- The browser cannot read or select the Windows default printer by name. Change printers in Windows; no app setting is required.
- The browser cannot confirm that paper physically printed. The app reports that the ticket was sent; use **Reprint ticket** from an entry if needed.
- Without `--kiosk-printing`, Chrome shows its normal print dialog.

## API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/entries` | List entries. Query: `search`, `page`, `pageSize` (10/20/50/100), `sort` (`raffleNo`, `fullName`, `department`, `createdAt`), `order` (`asc`, `desc`). |
| `POST` | `/api/entries` | Register by `{ "rfid": "..." }`. Returns `201` for a new entry, `200` with `alreadyRegistered: true` for an existing entry, `404` for an unknown card, `503` if EMS is unavailable. |
| `GET` | `/api/entries/[id]` | Entry detail with photo (when EMS is available) and QR data URL. |
| `GET` | `/api/entries/export` | Download `.xlsx` for the current `search` filter. |

The application is intended for the internal event LAN and has no login, matching the previous setup. Do not expose it directly to the internet.
