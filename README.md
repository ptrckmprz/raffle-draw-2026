# Casino Plus Raffle Draw 2026

Employee raffle registration for Casino Plus: scan an RFID card, save the entry, print the ticket to a selected Windows printer, and search the entry list.

## Features

- RFID scan-and-register on `/` with immediate ticket printing — staff just tap the employee ID; no input needs to be selected or clicked
- Continuous tap flow: the ticket pops up, plays a scroll-out printing animation, and closes itself automatically — tap the next card at any time
- Global keyboard-wedge capture that stays active while the ticket popup is showing, pauses for entry/printer dialogs, and leaves normal typing in the search box untouched
- Duplicate-registration protection; repeated scans show a brief notice and never print a second ticket
- Server-side silent printing: the server builds a 78 × 160 mm ticket PDF and sends it straight to the selected Windows printer — no Chrome print dialog
- Printer names stored in the database (`raffle_printers`) and managed from the header **Printer** dialog
- Searchable, sortable, paginated entry list
- Auto-refreshing list every 5 seconds plus a manual **Refresh** button
- Printable 78 × 160 mm pure-black ticket (black-only thermal printers) with two matching raffle number blocks and three stubs
- Read-only entry verification page at `/verify/[id]`
- Excel export of the current search results

## Stack

- Next.js 16 App Router, React 19, TypeScript strict mode
- Tailwind CSS 4 with the Wensity component system (`src/components/wensity/`)
- TanStack Query v5 for client data, Zod for request validation
- `mysql2/promise` for EMS (read-only) and the raffle database
- `pdfkit` for the ticket PDF, `pdf-to-printer` for Windows printing, and `exceljs` for exports
- No Prisma

## Project structure

`src/` follows the ten-folder architecture from `AGENTS.md`:

```text
src/
├── app/                 # Pages and API route handlers
├── components/wensity/  # Wensity design system primitives
├── contexts/
├── hooks/               # TanStack queries and mutations (entries, printers)
├── lib/                 # DB pools, entry service, EMS lookup, PDF, printing, Excel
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
| `DATABASE_URL` | Raffle database URL: `mysql://user:password@host:3306/raffle_draw`. The app writes to `raffle_entries` and `raffle_printers` here. |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_ROOT`, `DB_PASSWORD` | Fallback raffle database settings used when `DATABASE_URL` is not set. |
| `EMS_DATABASE_URL` | EMS database URL: `mysql://user:password@host:3306/emsdb`. Used only for `SELECT` employee lookups. |

Printer names are **not** environment variables anymore. Add them in the app or directly in the `raffle_printers` table.

URL credentials and database names containing reserved characters must be percent-encoded.

## Database

Apply the schema files to the raffle database:

```bash
mysql -h <raffle-db-host> -u <user> -p <raffle-database-name> < database/1.sql
mysql -h <raffle-db-host> -u <user> -p <raffle-database-name> < database/2_raffle_printers.sql
```

- `1.sql` creates `raffle_entries`. The old `tb_draw` table is not used or modified.
- `2_raffle_printers.sql` creates `raffle_printers` (`id`, `name`, `is_active`, timestamps). At most one printer is active; the active row is the Windows printer used for printing. EMS tables are never written by this app.

Existing installations only need to run `2_raffle_printers.sql`.

## Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3033` (or the `PORT` in your `.env`). On the Windows PC use `http://localhost:3033` or the PC's LAN address.

Quality checks:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

Printing only works when the server runs on Windows (`pdf-to-printer` uses Windows printers). On macOS/Linux the rest of the app works, and a print attempt returns a clear "Printing requires the server to run on Windows" error.

## Production — Windows PC

The app and printer run on the same Windows PC. Nothing needs to be installed on the printer besides its normal Windows driver.

```bat
pnpm install
pnpm build
set PORT=3033
pnpm start
```

Open `http://localhost:3033` in normal Chrome — no kiosk flags, policy, or print helper are needed. `pnpm build` also outputs `.next/standalone`; the `postbuild` script copies `public/` and `.next/static/` into it and removes any `.env` copies.

Docker/Linux images cannot print to Windows printers. Use them only for UI/API work that does not print.

## Printing on the Windows PC

Printing is server-side: `POST /api/print` builds the ticket PDF with `pdfkit` and sends it to the active printer with `pdf-to-printer`.

Setup once on the PC:

1. Confirm the printer is installed and shows up in **Settings → Bluetooth & devices → Printers & scanners**. Note its exact name (for example `Tysso Thermal Receipt Printer`).
2. Start the app on this PC (see above) and open it in Chrome.
3. Click the **Printer** button in the app header, type the printer name exactly as shown in Windows, and click **Add printer**. The first printer added becomes active automatically. You can save several printers and use **Set active** to switch.
4. Set the printer driver's paper size to the roll paper used for tickets. The app sends jobs with the fixed paper size `Roll Paper 100 x 400 mm` and scale `noscale` (defined as `PRINT_PAPER_SIZE` in `src/lib/printer.ts`); change that constant if the driver uses a different paper name.
5. Scan an employee ID. The entry is saved, the ticket pops up with a printing animation, prints without any Chrome dialog, and closes itself. Keep tapping cards — no button needs to be clicked. To send another copy, open an entry in the list and choose **Reprint ticket**.

### If printing fails

The ticket popup shows the error briefly and an error alert stays at the top of the page until dismissed. Check that:

- the server is running on the same Windows PC as the printer and is not inside Docker/Linux;
- the active printer name in the header **Printer** dialog matches Windows exactly (rename it in the dialog if not);
- the printer is on, has paper, and its queue is not paused;
- the paper size in the printer driver matches `Roll Paper 100 x 400 mm`.

To change printers, open **Printer** in the header, add the new name, and click **Set active**. Deleting the active printer leaves no printer selected until another is set.

Limitations:

- The server confirms the job was sent to the Windows print queue, not that paper physically came out. Use **Reprint ticket** if needed.
- The app is intended for one Windows PC. Printing always happens on the PC running the server; `/verify/[id]` can still be opened directly by URL (printed tickets no longer include a QR code).

## Scanning on Windows

The page does not use a visible scan input. It listens for keyboard-wedge input at the window level: when staff tap an employee ID, the scanner types the ID and presses Enter, and the app registers that entry. Scans stay active while the ticket popup is animating (a new scan replaces the popup and prints the new ticket), pause for the entry-details and printer-settings dialogs, and normal typing in the search box is not treated as a scan. Pressing Enter in the search box leaves the field, so the next tap is captured immediately.

## API

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/entries` | List entries. Query: `search`, `page`, `pageSize` (10/20/50/100), `sort` (`raffleNo`, `fullName`, `department`, `createdAt`), `order` (`asc`, `desc`). |
| `POST` | `/api/entries` | Register by `{ "rfid": "..." }`. Returns `201` for a new entry, `200` with `alreadyRegistered: true` for an existing entry, `404` for an unknown card, `503` if EMS is unavailable. |
| `GET` | `/api/entries/[id]` | Entry detail with photo (when EMS is available). |
| `GET` | `/api/entries/export` | Download `.xlsx` for the current `search` filter. |
| `GET` | `/api/printers` | List saved printers and the active printer. |
| `POST` | `/api/printers` | Add a printer by `{ "name": "..." }`. The first printer becomes active. `409` if the name already exists. |
| `PATCH` | `/api/printers/[id]` | Rename and/or activate a printer with `{ "name"?: "...", "isActive"?: true }`. |
| `DELETE` | `/api/printers/[id]` | Remove a printer. |
| `POST` | `/api/print` | Print an entry by `{ "entryId": 12 }` to the active Windows printer. `400` if no active printer is configured, `503` if the server is not on Windows, `500` with the printer error if the job fails. |

The application is intended for the internal event LAN and has no login, matching the previous setup. Do not expose it directly to the internet.
