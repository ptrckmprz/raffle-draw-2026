export type RafflePrinter = {
  id: number;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PrinterListResponse = {
  printers: RafflePrinter[];
  activePrinter: RafflePrinter | null;
};

export type PrintTicketResult = {
  ok: true;
  printerName: string;
  message: string;
};
