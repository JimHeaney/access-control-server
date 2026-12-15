import test from "node:test";
import assert from "node:assert/strict";
import { shiftCreditCents, shiftCreditDescription } from "./shiftCredits.js";

test("credit scales with shift length", () => {
  const start = new Date("2026-12-15T16:00:00Z");
  assert.equal(shiftCreditCents(start, new Date("2026-12-15T18:00:00Z"), 500), 1000);
  assert.equal(shiftCreditCents(start, new Date("2026-12-15T16:30:00Z"), 500), 250);
});

test("no credit without a positive rate or duration", () => {
  const start = new Date("2026-12-15T16:00:00Z");
  assert.equal(shiftCreditCents(start, new Date("2026-12-15T18:00:00Z"), 0), 0);
  assert.equal(shiftCreditCents(start, start, 500), 0);
});

test("description uses the shift time zone", () => {
  const start = new Date("2026-12-15T16:00:00Z");
  const end = new Date("2026-12-15T18:00:00Z");
  assert.equal(shiftCreditDescription(start, end, "America/New_York"), "Shift Credit for 12/15/2026 11:00-13:00");
});
