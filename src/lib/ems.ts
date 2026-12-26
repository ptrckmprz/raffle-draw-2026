import "server-only";

import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";

import { getEmsDbConnection } from "@/lib/db-config";

type EmployeeRow = RowDataPacket & {
  FName: string | null;
  MName: string | null;
  LName: string | null;
  Department_type: string | null;
  Position_type: string | null;
  employee_rfid: string;
  employee_id: string | number | null;
  emp_image: Buffer | Uint8Array | string | null;
};

export type EmsEmployee = {
  rfid: string;
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  photoDataUrl: string | null;
};

export class EmsUnavailableError extends Error {
  constructor() {
    super("Employee records are temporarily unavailable.");
    this.name = "EmsUnavailableError";
  }
}

const globalForEms = globalThis as typeof globalThis & {
  emsDbPool?: Pool;
};

function createEmsPool(): Pool {
  return mysql.createPool({
    ...getEmsDbConnection(),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

/**
 * Created on first use so `next build` does not need runtime EMS credentials.
 */
function getEmsDb(): Pool {
  if (!globalForEms.emsDbPool) {
    globalForEms.emsDbPool = createEmsPool();
  }

  return globalForEms.emsDbPool;
}

function text(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

function imageMimeType(bytes: Uint8Array): string {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }

  return "image/jpeg";
}

function toPhotoDataUrl(image: EmployeeRow["emp_image"]): string | null {
  if (!image) {
    return null;
  }

  if (typeof image === "string") {
    if (!image.trim()) {
      return null;
    }

    return image.startsWith("data:")
      ? image
      : `data:image/jpeg;base64,${image}`;
  }

  const bytes = Buffer.isBuffer(image)
    ? image
    : Buffer.from(image.buffer, image.byteOffset, image.byteLength);

  if (bytes.length === 0) {
    return null;
  }

  return `data:${imageMimeType(bytes)};base64,${bytes.toString("base64")}`;
}

/**
 * Read-only EMS lookup. EMS must never receive writes from this application.
 */
export async function findEmployeeByRfid(
  rfid: string,
): Promise<EmsEmployee | null> {
  try {
    const [rows] = await getEmsDb().query<EmployeeRow[]>(
      `
        SELECT
          emp.FName,
          emp.MName,
          emp.LName,
          emp.Department_type,
          emp.Position_type,
          creden.employee_rfid,
          creden.employee_id,
          img.emp_image
        FROM tb_employeecreden AS creden
        JOIN tb_employee AS emp
          ON creden.employee_id = emp.employee_id
        LEFT JOIN tb_employeeimg AS img
          ON emp.employee_id = img.employee_ID
        WHERE creden.employee_rfid = ?
        LIMIT 1
      `,
      [rfid],
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];

    return {
      rfid: row.employee_rfid,
      employeeId: row.employee_id == null ? "" : String(row.employee_id),
      fullName: [row.FName, row.MName, row.LName]
        .map((part) => text(part))
        .filter(Boolean)
        .join(" "),
      department: text(row.Department_type),
      position: text(row.Position_type),
      photoDataUrl: toPhotoDataUrl(row.emp_image),
    };
  } catch (error) {
    console.error("EMS employee lookup failed:", error);
    throw new EmsUnavailableError();
  }
}
