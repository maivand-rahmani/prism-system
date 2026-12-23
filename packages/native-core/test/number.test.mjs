import assert from "node:assert/strict";
import { test } from "node:test";

import { clampNumber, parseNumberText, snapNumber } from "../dist/behavior/number.js";

test("values snap to the grid without binary noise", () => {
  assert.equal(snapNumber(0.1 + 0.2, { min: 0, step: 0.1 }), 0.3);
  assert.equal(snapNumber(7, { min: 1, max: 10, step: 3 }), 7);
  assert.equal(snapNumber(8.6, { min: 1, max: 10, step: 3 }), 10);
  assert.equal(snapNumber(-7, { step: 5 }), -5);
  assert.equal(snapNumber(3, { step: 1e-7 }), 3);
});

test("a maximum off the grid falls back to the last reachable value", () => {
  assert.equal(snapNumber(99, { min: 0, max: 10, step: 4 }), 8);
  assert.equal(snapNumber(99, { min: 5, max: 6, step: 4 }), 5);
  assert.equal(clampNumber(5, { min: 10, max: 1 }), 10);
});

test("typed text is a number only when it is complete", () => {
  for (const [text, value] of [
    ["42", 42],
    ["-3", -3],
    ["2,5", 2.5],
    [" 1 000 ", 1000],
    ["۱۲٫۵", 12.5],
    ["٣٤", 34],
    ["−7", -7],
    [".5", 0.5],
  ]) {
    assert.equal(parseNumberText(text), value, text);
  }
  for (const text of ["", "-", ".", "abc", "1.2.3", "1e5", "NaN", "Infinity", "0x10"]) {
    assert.equal(parseNumberText(text), null, text);
  }
});
