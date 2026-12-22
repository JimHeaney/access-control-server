export type SpaceStatus = "OPEN" | "CLOSED" | "OPENING SOON" | "CLOSING SOON" | "TEMPORARILY CLOSED";
export type StaffChoice = "OPEN" | "CLOSED";

export const OPENING_SOON_MINUTES = 15;
export const CLOSING_SOON_MINUTES = 60;

const TIMEZONE = "America/New_York";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function localParts(d: Date): { date: string; minutes: number } {
  const p: Record<string, string> = {};
  for (const part of partsFormatter.formatToParts(d)) p[part.type] = part.value;
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** "HH:MM" or "HH:MM:SS" to minutes since midnight, or null when missing / unparseable */
export function timeToMinutes(time: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export interface StatusInput {
  /** Scheduled hours today; null open/close or closedToday means no scheduled hours */
  open: string | null | undefined;
  close: string | null | undefined;
  closedToday: boolean;
  /** Manager enabled staff-set status */
  manual: boolean;
  staffStatus?: StaffChoice | null;
  staffStatusSetAt?: string | null;
  now?: Date;
}

/** The staff choice, if it is still relevant right now. Choices expire at the scheduled close time. */
function effectiveStaffChoice(input: StatusInput, now: { date: string; minutes: number }, openMin: number | null, closeMin: number | null): StaffChoice | null {
  if (!input.staffStatus || !input.staffStatusSetAt) return null;
  const set = localParts(new Date(input.staffStatusSetAt));
  if (set.date !== now.date) return null;
  if (closeMin !== null && now.minutes >= closeMin && set.minutes < closeMin) return null;
  // Closing before the scheduled opening is not a "temporary" closure
  if (input.staffStatus === "CLOSED" && openMin !== null && set.minutes < openMin) return null;
  return input.staffStatus;
}

export function computeStatus(input: StatusInput): SpaceStatus {
  const now = localParts(input.now ?? new Date());
  const openMin = input.closedToday ? null : timeToMinutes(input.open);
  const closeMin = input.closedToday ? null : timeToMinutes(input.close);
  const scheduled = openMin !== null && closeMin !== null;

  if (!input.manual) {
    if (!scheduled) return "CLOSED";
    if (now.minutes >= openMin - OPENING_SOON_MINUTES && now.minutes < openMin) return "OPENING SOON";
    if (now.minutes < openMin || now.minutes >= closeMin) return "CLOSED";
    return now.minutes >= closeMin - CLOSING_SOON_MINUTES ? "CLOSING SOON" : "OPEN";
  }

  const choice = effectiveStaffChoice(input, now, openMin, closeMin);

  if (!scheduled || now.minutes < openMin - OPENING_SOON_MINUTES || now.minutes >= closeMin) {
    return choice === "OPEN" ? "OPEN" : "CLOSED";
  }
  if (now.minutes < openMin) {
    return choice === "OPEN" ? "OPEN" : "OPENING SOON";
  }
  if (choice === "CLOSED") return "TEMPORARILY CLOSED";
  if (choice === null) return "OPENING SOON";
  return now.minutes >= closeMin - CLOSING_SOON_MINUTES ? "CLOSING SOON" : "OPEN";
}

/** True when staff have the space open outside of its scheduled hours */
export function isOpenOutsideHours(input: StatusInput): boolean {
  if (!input.manual) return false;
  const now = localParts(input.now ?? new Date());
  const openMin = input.closedToday ? null : timeToMinutes(input.open);
  const closeMin = input.closedToday ? null : timeToMinutes(input.close);
  if (effectiveStaffChoice(input, now, openMin, closeMin) !== "OPEN") return false;
  return openMin === null || closeMin === null || now.minutes < openMin || now.minutes >= closeMin;
}

export function statusColor(status: SpaceStatus): "success.main" | "warning.main" | "error.main" {
  if (status === "OPEN") return "success.main";
  if (status === "CLOSED") return "error.main";
  return "warning.main";
}
