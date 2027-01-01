import "server-only";

import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { EmsUnavailableError, findEmployeeByRfid } from "@/lib/ems";
import { getRaffleDb } from "@/lib/raffle-db";
import type { PaginatedResponse } from "@/types/api";
import type {
  RaffleEntry,
  RaffleEntryDetail,
  RegisterEntryResult,
} from "@/types/entry";
import { formatRaffleNo } from "@/utils/format-raffle-number";
import type {
  ExportEntriesQuery,
  ListEntriesQuery,
  UpdateEntryWinnerInput,
} from "@/validations/entry";

type EntryRow = RowDataPacket & {
  id: number | string;
  employee_rfid: string;
  employee_id: string;
  full_name: string;
  department: string | null;
  position: string | null;
  won: number | boolean;
  prize: string | null;
  created_at: Date | string;
};

type CountRow = RowDataPacket & {
  total: number | string;
};

type EntriesFilter = {
  whereSql: string;
  params: Array<string | number>;
};

const SORT_COLUMNS: Record<ListEntriesQuery["sort"], string> = {
  raffleNo: "id",
  fullName: "full_name",
  department: "department",
  createdAt: "created_at",
};

const ENTRY_COLUMNS = `
  id,
  employee_rfid,
  employee_id,
  full_name,
  department,
  position,
  won,
  prize,
  created_at
`;

function toIsoString(value: Date | string): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? new Date().toISOString()
      : value.toISOString();
  }

  const normalized = value.includes("T")
    ? value
    : value.replace(" ", "T");
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const parsed = new Date(hasZone ? normalized : `${normalized}Z`);

  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

function mapEntryRow(row: EntryRow): RaffleEntry {
  const id = Number(row.id);

  return {
    id,
    raffleNo: formatRaffleNo(id),
    employeeId: row.employee_id,
    fullName: row.full_name,
    department: row.department ?? "",
    position: row.position ?? "",
    won: Boolean(row.won),
    prize: row.prize ?? null,
    createdAt: toIsoString(row.created_at),
  };
}

function buildEntriesFilter(
  search: string,
  won: ListEntriesQuery["won"],
): EntriesFilter | null {
  const conditions: string[] = [];
  const params: Array<string | number> = [];
  const trimmed = search.trim();

  if (trimmed) {
    const pattern = `%${trimmed}%`;
    const searchConditions = [
      "full_name LIKE ?",
      "department LIKE ?",
      "position LIKE ?",
      "employee_id LIKE ?",
      "LPAD(id, 4, '0') LIKE ?",
    ];
    const searchParams: Array<string | number> = [
      pattern,
      pattern,
      pattern,
      pattern,
      pattern,
    ];

    if (/^\d+$/.test(trimmed)) {
      const numericSearch = Number(trimmed);

      if (Number.isSafeInteger(numericSearch) && numericSearch > 0) {
        searchConditions.push("id = ?");
        searchParams.push(numericSearch);
      }
    }

    conditions.push(`(${searchConditions.join(" OR ")})`);
    params.push(...searchParams);
  }

  if (won === "won" || won === "not-won") {
    conditions.push("won = ?");
    params.push(won === "won" ? 1 : 0);
  }

  if (conditions.length === 0) {
    return null;
  }

  return {
    whereSql: `WHERE ${conditions.join(" AND ")}`,
    params,
  };
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}

async function findEntryRowById(id: number): Promise<EntryRow | null> {
  const [rows] = await getRaffleDb().query<EntryRow[]>(
    `SELECT ${ENTRY_COLUMNS} FROM raffle_entries WHERE id = ? LIMIT 1`,
    [id],
  );

  return rows[0] ?? null;
}

async function findEntryRowByRfid(rfid: string): Promise<EntryRow | null> {
  const [rows] = await getRaffleDb().query<EntryRow[]>(
    `SELECT ${ENTRY_COLUMNS} FROM raffle_entries WHERE employee_rfid = ? LIMIT 1`,
    [rfid],
  );

  return rows[0] ?? null;
}

async function resolvePhotoDataUrl(rfid: string): Promise<string | null> {
  try {
    const employee = await findEmployeeByRfid(rfid);

    return employee?.photoDataUrl ?? null;
  } catch (error) {
    if (error instanceof EmsUnavailableError) {
      return null;
    }

    throw error;
  }
}

async function buildEntryDetail(
  row: EntryRow,
  knownPhotoDataUrl?: string | null,
): Promise<RaffleEntryDetail> {
  const entry = mapEntryRow(row);
  const photoDataUrl =
    knownPhotoDataUrl === undefined
      ? await resolvePhotoDataUrl(row.employee_rfid)
      : knownPhotoDataUrl;

  return {
    ...entry,
    photoDataUrl,
  };
}

export async function getEntryForPrint(
  id: number,
): Promise<RaffleEntry | null> {
  const row = await findEntryRowById(id);

  return row ? mapEntryRow(row) : null;
}

export async function listEntries(
  query: ListEntriesQuery,
): Promise<PaginatedResponse<RaffleEntry>> {
  const filter = buildEntriesFilter(query.search, query.won);
  const whereSql = filter?.whereSql ?? "";
  const filterParams = filter?.params ?? [];
  const sortColumn = SORT_COLUMNS[query.sort];
  const direction = query.order === "asc" ? "ASC" : "DESC";
  const secondarySort =
    sortColumn === "id" ? "" : `, id ${direction}`;
  const offset = (query.page - 1) * query.pageSize;

  const [rows] = await getRaffleDb().query<EntryRow[]>(
    `
      SELECT ${ENTRY_COLUMNS}
      FROM raffle_entries
      ${whereSql}
      ORDER BY ${sortColumn} ${direction}${secondarySort}
      LIMIT ? OFFSET ?
    `,
    [...filterParams, query.pageSize, offset],
  );

  const [countRows] = await getRaffleDb().query<CountRow[]>(
    `
      SELECT COUNT(*) AS total
      FROM raffle_entries
      ${whereSql}
    `,
    filterParams,
  );

  const total = Number(countRows[0]?.total ?? 0);

  return {
    items: rows.map(mapEntryRow),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function listEntriesForExport(
  query: ExportEntriesQuery,
): Promise<RaffleEntry[]> {
  const filter = buildEntriesFilter(query.search, query.won);
  const whereSql = filter?.whereSql ?? "";
  const params = filter?.params ?? [];

  const [rows] = await getRaffleDb().query<EntryRow[]>(
    `
      SELECT ${ENTRY_COLUMNS}
      FROM raffle_entries
      ${whereSql}
      ORDER BY id ASC
    `,
    params,
  );

  return rows.map(mapEntryRow);
}

export async function getEntryDetail(
  id: number,
): Promise<RaffleEntryDetail | null> {
  const row = await findEntryRowById(id);

  if (!row) {
    return null;
  }

  return buildEntryDetail(row);
}

export async function registerEntry(
  rfid: string,
): Promise<RegisterEntryResult | null> {
  const existing = await findEntryRowByRfid(rfid);

  if (existing) {
    return {
      entry: await buildEntryDetail(existing),
      alreadyRegistered: true,
    };
  }

  const employee = await findEmployeeByRfid(rfid);

  if (!employee) {
    return null;
  }

  let insertedId: number;

  try {
    const [result] = await getRaffleDb().query<ResultSetHeader>(
      `
        INSERT INTO raffle_entries (
          employee_rfid,
          employee_id,
          full_name,
          department,
          position
        )
        VALUES (?, ?, ?, ?, ?)
      `,
      [
        employee.rfid,
        employee.employeeId,
        employee.fullName,
        employee.department,
        employee.position,
      ],
    );

    insertedId = Number(result.insertId);
  } catch (error) {
    if (!isDuplicateEntryError(error)) {
      throw error;
    }

    const racedEntry = await findEntryRowByRfid(rfid);

    if (!racedEntry) {
      throw error;
    }

    return {
      entry: await buildEntryDetail(racedEntry),
      alreadyRegistered: true,
    };
  }

  const insertedRow = await findEntryRowById(insertedId);

  if (!insertedRow) {
    throw new Error("The raffle entry was inserted but could not be loaded.");
  }

  return {
    entry: await buildEntryDetail(insertedRow, employee.photoDataUrl),
    alreadyRegistered: false,
  };
}

export async function updateEntryWinner(
  id: number,
  input: UpdateEntryWinnerInput,
): Promise<RaffleEntryDetail | null> {
  const existing = await findEntryRowById(id);

  if (!existing) {
    return null;
  }

  const prize = input.won ? (input.prize?.trim() ?? null) : null;

  await getRaffleDb().query<ResultSetHeader>(
    `UPDATE raffle_entries SET won = ?, prize = ? WHERE id = ?`,
    [input.won ? 1 : 0, prize, id],
  );

  const updatedRow = await findEntryRowById(id);

  if (!updatedRow) {
    return null;
  }

  return buildEntryDetail(updatedRow);
}
