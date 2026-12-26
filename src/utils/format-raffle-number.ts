const RAFFLE_NUMBER_MIN_DIGITS = 4;

export function formatRaffleNo(id: number): string {
  return String(id).padStart(RAFFLE_NUMBER_MIN_DIGITS, "0");
}
