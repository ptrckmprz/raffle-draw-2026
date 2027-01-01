import "server-only";

import ExcelJS from "exceljs";

import type { RaffleEntry } from "@/types/entry";
import { formatEntryDate, formatEntryTime } from "@/utils/format-date";

export async function buildEntriesWorkbook(
  entries: RaffleEntry[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Casino Plus Raffle Draw 2026";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("Raffle Entries", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  worksheet.columns = [
    { header: "#", key: "index", width: 8 },
    { header: "Raffle Number", key: "raffleNo", width: 18 },
    { header: "Employee Name", key: "fullName", width: 34 },
    { header: "Employee ID", key: "employeeId", width: 18 },
    { header: "Department", key: "department", width: 28 },
    { header: "Position", key: "position", width: 28 },
    { header: "Won", key: "won", width: 10 },
    { header: "Prize", key: "prize", width: 28 },
    { header: "Registered Date", key: "registeredDate", width: 18 },
    { header: "Registered Time", key: "registeredTime", width: 16 },
  ];

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD81F2A" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };
  headerRow.height = 22;

  entries.forEach((entry, index) => {
    const row = worksheet.addRow({
      index: index + 1,
      raffleNo: entry.raffleNo,
      fullName: entry.fullName.toUpperCase(),
      employeeId: entry.employeeId,
      department: entry.department,
      position: entry.position,
      won: entry.won ? "Yes" : "No",
      prize: entry.prize ?? "",
      registeredDate: formatEntryDate(entry.createdAt),
      registeredTime: formatEntryTime(entry.createdAt),
    });

    row.alignment = { vertical: "middle" };
  });

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: worksheet.columns.length },
  };

  const data = await workbook.xlsx.writeBuffer();

  return Buffer.from(data);
}
