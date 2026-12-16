import assert from "node:assert/strict";
import { test } from "node:test";
import { currentStatus, statusWithOverride } from "./TimeUtils.js";

// January: America/New_York is UTC-5
const at = (hhmm: string) => new Date(`2026-01-15T${hhmm}:00-05:00`);

test("schedule shows opening soon in the 15 minutes before opening", () => {
  assert.equal(currentStatus("09:00", "17:00", at("08:30")), "CLOSED");
  assert.equal(currentStatus("09:00", "17:00", at("08:45")), "OPENING SOON");
  assert.equal(currentStatus("09:00", "17:00", at("09:00")), "OPEN");
  assert.equal(currentStatus("09:00", "17:00", at("16:30")), "CLOSING SOON");
  assert.equal(currentStatus("09:00", "17:00", at("17:00")), "CLOSED");
});

test("OPEN override before opening time reads opening soon", () => {
  assert.equal(statusWithOverride("09:00", "17:00", "OPEN", at("07:00")), "OPENING SOON");
  assert.equal(statusWithOverride("09:00", "17:00", "OPEN", at("12:00")), "OPEN");
  assert.equal(statusWithOverride("09:00", "17:00", "OPEN", at("18:00")), "CLOSED");
});

test("CLOSED override during hours reads temporarily closed", () => {
  assert.equal(statusWithOverride("09:00", "17:00", "CLOSED", at("12:00")), "TEMPORARILY CLOSED");
  assert.equal(statusWithOverride("09:00", "17:00", "CLOSED", at("08:50")), "TEMPORARILY CLOSED");
  assert.equal(statusWithOverride("09:00", "17:00", "CLOSED", at("07:00")), "CLOSED");
  assert.equal(statusWithOverride("09:00", "17:00", "CLOSED", at("18:00")), "CLOSED");
});

test("AUTO follows the schedule", () => {
  assert.equal(statusWithOverride("09:00", "17:00", "AUTO", at("12:00")), "OPEN");
});
