import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatReservationAnswers,
  processReservationAnswers,
  ReservationBlock,
  validateReservationBlocks,
} from "./reservationForm.js";

const BLOCKS: ReservationBlock[] = [
  { id: "intro", type: "markdown", text: "Read the **rules**" },
  { id: "pic", type: "image", image: "rules.png" },
  { id: "purpose", type: "question", label: "Purpose", questionType: "short", required: true },
  { id: "material", type: "question", label: "Material", questionType: "single", options: ["PLA", "ABS"] },
  { id: "extras", type: "question", label: "Extras", questionType: "multi", options: ["Tools", "Help"] },
];

test("validateReservationBlocks rejects bad blocks", () => {
  assert.throws(() => validateReservationBlocks([
    { id: "a", type: "markdown", text: "x" },
    { id: "a", type: "markdown", text: "y" },
  ]), /Duplicate/);
  assert.throws(() => validateReservationBlocks([
    { id: "q", type: "question", label: "Q", questionType: "single", options: [] },
  ]), /option/);
  assert.throws(() => validateReservationBlocks([{ id: "i", type: "image" }]), /image/);
  assert.doesNotThrow(() => validateReservationBlocks(BLOCKS));
});

test("processReservationAnswers enforces required, choices and single answers", () => {
  assert.equal(processReservationAnswers(BLOCKS, {}).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", material: "Wood" }).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", material: ["PLA", "ABS"] }).ok, false);
  assert.equal(processReservationAnswers(BLOCKS, { purpose: "x", extras: ["Tools", "Nope"] }).ok, false);
});

test("processReservationAnswers keeps answered questions and formatting lists them", () => {
  const result = processReservationAnswers(BLOCKS, { purpose: " Prototype ", extras: ["Tools", "Help"] });
  assert.ok(result.ok);
  assert.deepEqual(result.answers.map((a) => a.id), ["purpose", "extras"]);
  assert.equal(formatReservationAnswers(result.answers), "*Purpose:* Prototype\n*Extras:* Tools, Help");
});
