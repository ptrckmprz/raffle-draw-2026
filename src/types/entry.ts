import type { EntrySortField, SortOrder } from "@/validations/entry";

export type RaffleEntry = {
  id: number;
  raffleNo: string;
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  createdAt: string;
};

export type RaffleEntryDetail = RaffleEntry & {
  photoDataUrl: string | null;
  qrCodeDataUrl: string;
};

export type PrintableRaffleEntry = RaffleEntry & {
  qrCodeDataUrl: string;
};

export type RegisterEntryResult = {
  entry: RaffleEntryDetail;
  alreadyRegistered: boolean;
};

export type ListEntriesParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: EntrySortField;
  order?: SortOrder;
};
