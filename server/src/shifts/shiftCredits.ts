/** Pure helpers for paying staff Construct Credits for completed shifts. */

/** Credits (in cents) owed for a time range at an hourly rate in cents */
export function shiftCreditCents(start: Date, end: Date, rateCents: number): number {
  const hours = (end.getTime() - start.getTime()) / (60 * 60 * 1000);
  if (!(hours > 0) || !(rateCents > 0)) {
    return 0;
  }
  return Math.round(hours * rateCents);
}

/** e.g. "Shift Credit for 12/15/2026 11:00-13:00" */
export function shiftCreditDescription(start: Date, end: Date, timeZone: string): string {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(start);
  const time = (d: Date) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  return `Shift Credit for ${date} ${time(start)}-${time(end)}`;
}
