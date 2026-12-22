import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeStatus, isOpenOutsideHours, StatusInput } from "./spaceStatus.js";

// 2026-01-15 is EST (UTC-5)
const at = (hhmm: string) => new Date(`2026-01-15T${hhmm}:00-05:00`);
const base: StatusInput = { open: "10:00:00", close: "17:00:00", closedToday: false, manual: false };

describe("auto mode", () => {
  it("follows the hours", () => {
    assert.equal(computeStatus({ ...base, now: at("09:00") }), "CLOSED");
    assert.equal(computeStatus({ ...base, now: at("09:45") }), "OPENING SOON");
    assert.equal(computeStatus({ ...base, now: at("10:00") }), "OPEN");
    assert.equal(computeStatus({ ...base, now: at("16:00") }), "CLOSING SOON");
    assert.equal(computeStatus({ ...base, now: at("17:00") }), "CLOSED");
    assert.equal(computeStatus({ ...base, closedToday: true, now: at("12:00") }), "CLOSED");
  });
});

describe("manual mode", () => {
  const manual = { ...base, manual: true };
  const opened = (hhmm: string) => ({ staffStatus: "OPEN" as const, staffStatusSetAt: at(hhmm).toISOString() });
  const closed = (hhmm: string) => ({ staffStatus: "CLOSED" as const, staffStatusSetAt: at(hhmm).toISOString() });

  it("stays opening soon until staff open", () => {
    assert.equal(computeStatus({ ...manual, now: at("09:50") }), "OPENING SOON");
    assert.equal(computeStatus({ ...manual, now: at("11:30") }), "OPENING SOON");
    assert.equal(computeStatus({ ...manual, ...opened("11:35"), now: at("11:40") }), "OPEN");
  });

  it("is closed well before opening", () => {
    assert.equal(computeStatus({ ...manual, now: at("08:00") }), "CLOSED");
  });

  it("shows closing soon an hour before close once open", () => {
    assert.equal(computeStatus({ ...manual, ...opened("10:05"), now: at("16:30") }), "CLOSING SOON");
  });

  it("shows temporarily closed when staff close early", () => {
    assert.equal(computeStatus({ ...manual, ...opened("10:05"), now: at("13:00") }), "OPEN");
    assert.equal(computeStatus({ ...manual, ...closed("13:00"), now: at("13:01") }), "TEMPORARILY CLOSED");
  });

  it("closes automatically at the scheduled close time", () => {
    assert.equal(computeStatus({ ...manual, ...opened("10:05"), now: at("17:00") }), "CLOSED");
  });

  it("ignores choices from earlier days", () => {
    const old = { staffStatus: "OPEN" as const, staffStatusSetAt: new Date("2026-01-14T11:00:00-05:00").toISOString() };
    assert.equal(computeStatus({ ...manual, ...old, now: at("12:00") }), "OPENING SOON");
  });

  it("honors opening outside the scheduled hours", () => {
    assert.equal(computeStatus({ ...manual, ...opened("19:00"), now: at("19:30") }), "OPEN");
    assert.equal(computeStatus({ ...manual, closedToday: true, ...opened("12:00"), now: at("12:30") }), "OPEN");
    assert.equal(computeStatus({ ...manual, closedToday: true, now: at("12:30") }), "CLOSED");
  });

  it("flags opening outside hours", () => {
    assert.equal(isOpenOutsideHours({ ...manual, ...opened("19:00"), now: at("19:30") }), true);
    assert.equal(isOpenOutsideHours({ ...manual, ...opened("10:05"), now: at("12:00") }), false);
    assert.equal(isOpenOutsideHours({ ...base, now: at("19:30") }), false);
  });
});
