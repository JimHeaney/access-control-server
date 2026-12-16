interface Day {
    dayID: number;
    name: string;
    open: string | undefined;
    close: string | undefined;
}

export function dayToString(day: number) {
    day = Number(day);
    switch (day) {
        case 0:
            return "Sunday";
        case 1:
            return "Monday";
        case 2:
            return "Tuesday";
        case 3:
            return "Wednesday";
        case 4:
            return "Thursday";
        case 5:
            return "Friday";
        case 6:
            return "Saturday";
        default:
            return "undefined";
    }
}

export function makeDayArray(rawHours: [{ type: string, dayOfTheWeek: number, time: string }]) {
    const week = new Array<Day>(7);
    for (let i = 0; i < 7; i++) {
        week[i] = {
            dayID: i,
            name: dayToString(i),
            open: undefined,
            close: undefined
        }
    }
    rawHours.forEach((hour) => {
        if (hour.type === "OPEN") {
            week[Number(hour.dayOfTheWeek) - 1].open = hour.time;
        } else if (hour.type === "CLOSE") {
            week[Number(hour.dayOfTheWeek) - 1].close = hour.time;
        }
    })

    return week;
}

export function reformatTime(time: string) {
    const split = time.split(":");
    let hours = Number(split[0]);

    let suffix = " AM";
    //Hours in PM
    if (hours > 11) {
        suffix = " PM";
        hours = hours === 12 ? 12 : hours - 12
    }

    return "" + hours + ":" + split[1] + suffix;
}

export type StatusOverride = "AUTO" | "OPEN" | "CLOSED";

export type ShopStatus = "OPEN" | "CLOSING SOON" | "OPENING SOON" | "CLOSED" | "TEMPORARILY CLOSED";

const OPENING_SOON_MINUTES = 15;
const CLOSING_SOON_MINUTES = 60;

function minutesOfDay(time: string) {
    const [h, m] = time.split(":");
    return Number(h) * 60 + Number(m);
}

function nowMinutes(now: Date) {
    const parts = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "numeric",
        timeZone: "America/New_York",
        hourCycle: "h23"
    }).formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return get("hour") * 60 + get("minute");
}

type Phase = "BEFORE" | "OPENING_SOON" | "OPEN" | "CLOSING_SOON" | "AFTER";

function schedulePhase(opening: string, closing: string, now: Date): Phase {
    if (!opening || !closing) {
        return "AFTER";
    }
    const cur = nowMinutes(now);
    const open = minutesOfDay(opening);
    const close = minutesOfDay(closing);

    if (cur < open - OPENING_SOON_MINUTES) return "BEFORE";
    if (cur < open) return "OPENING_SOON";
    if (cur >= close) return "AFTER";
    if (cur >= close - CLOSING_SOON_MINUTES) return "CLOSING_SOON";
    return "OPEN";
}

/** Status purely from the scheduled hours */
export function currentStatus(opening: string, closing: string, now = new Date()): ShopStatus {
    switch (schedulePhase(opening, closing, now)) {
        case "OPENING_SOON": return "OPENING SOON";
        case "OPEN": return "OPEN";
        case "CLOSING_SOON": return "CLOSING SOON";
        default: return "CLOSED";
    }
}

/**
 * Status taking a staff override into account.
 * OPEN before the scheduled opening reads "OPENING SOON" and CLOSED during scheduled hours reads "TEMPORARILY CLOSED".
 */
export function statusWithOverride(opening: string, closing: string, override: StatusOverride, now = new Date()): ShopStatus {
    const phase = schedulePhase(opening, closing, now);
    const scheduled = currentStatus(opening, closing, now);

    if (override === "OPEN") {
        if (phase === "BEFORE" || phase === "OPENING_SOON") return "OPENING SOON";
        return scheduled;
    }
    if (override === "CLOSED") {
        if (phase === "BEFORE" || phase === "AFTER") return "CLOSED";
        return "TEMPORARILY CLOSED";
    }
    return scheduled;
}

