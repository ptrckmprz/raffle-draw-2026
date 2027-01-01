import type {
  EntrySortField,
  EntryWonFilter,
  SortOrder,
} from "@/validations/entry";

export type RaffleEntry = {
  id: number;
  raffleNo: string;
  employeeId: string;
  fullName: string;
  department: string;
  position: string;
  won: boolean;
  prize: string | null;
  createdAt: string;
};

export type RaffleEntryDetail = RaffleEntry & {
  photoDataUrl: string | null;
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
  won?: EntryWonFilter;
};
