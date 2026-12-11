import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SIGNUP_BLOCKS, processSignupAnswers, validateSignupBlocks } from "./signupForm.js";

const NOW = new Date("2026-06-01");

test("default form is valid", () => {
  assert.doesNotThrow(() => validateSignupBlocks(DEFAULT_SIGNUP_BLOCKS));
});

test("validateSignupBlocks rejects duplicate ids and duplicate field mappings", () => {
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "markdown", text: "x" },
    { id: "a", type: "markdown", text: "y" },
  ]), /Duplicate/);
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "question", questionType: "text", label: "A", field: "pronouns" },
    { id: "b", type: "question", questionType: "text", label: "B", field: "pronouns" },
  ]), /More than one/);
  assert.throws(() => validateSignupBlocks([
    { id: "a", type: "question", questionType: "select", label: "A" },
  ]), /option/);
});

test("students must answer required questions", () => {
  const result = processSignupAnswers(DEFAULT_SIGNUP_BLOCKS, { pronouns: "They / Them" }, "abc1234", NOW);
  assert.equal(result.ok, false);
});

test("student answers map to profile fields", () => {
  const result = processSignupAnswers(
    DEFAULT_SIGNUP_BLOCKS,
    { pronouns: " They / Them ", college: "CAD", expectedGraduation: "Fall 2027" },
    "abc1234",
    NOW
  );
  assert.deepEqual(result.ok && result.profile, { pronouns: "They / Them", college: "CAD", expectedGraduation: "Fall 2027" });
});

test("select answers must be one of the options", () => {
  const result = processSignupAnswers(
    DEFAULT_SIGNUP_BLOCKS,
    { college: "NOPE", expectedGraduation: "Fall 2027" },
    "abc1234",
    NOW
  );
  assert.equal(result.ok, false);
});

test("hidden questions are skipped and use their hidden value", () => {
  const result = processSignupAnswers(DEFAULT_SIGNUP_BLOCKS, { pronouns: "" }, "faculty", NOW);
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.profile.expectedGraduation, "Faculty");
  assert.equal(result.ok && result.profile.college, "");
});

test("required checkbox must be checked and custom answers are kept", () => {
  const blocks = validateSignupBlocks([
    { id: "agree", type: "question", questionType: "checkbox", label: "I agree", required: true },
    { id: "why", type: "question", questionType: "text", label: "Why?" },
  ]);
  assert.equal(processSignupAnswers(blocks, { agree: "false" }, "u").ok, false);
  const ok = processSignupAnswers(blocks, { agree: "true", why: "To make" }, "u");
  assert.deepEqual(ok.ok && ok.answers, { agree: "true", why: "To make" });
});
