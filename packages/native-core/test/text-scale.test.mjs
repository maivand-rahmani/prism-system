import assert from "node:assert/strict";
import { test } from "node:test";

import { androidLineHeight, androidScaledSize } from "../dist/theme/text-scale.js";

test("the curve matches what an Android 16 emulator drew at twice the size", () => {
  // Measured heights of a heading line and a button label line, in dp.
  assert.ok(Math.abs(androidScaledSize(39.24, 2) - 46.1) < 0.5);
  assert.ok(Math.abs(androidScaledSize(23, 2) - 35.3) < 0.5);
  assert.equal(androidScaledSize(16, 1), 16);
});

test("a line keeps its proportion to the text at every scale", () => {
  for (const scale of [1, 1.1, 1.3, 1.7, 2]) {
    for (const size of [13, 16, 21, 34, 46]) {
      const line = androidLineHeight(size, 1.45, scale);
      const drawn = androidScaledSize(line, scale) / androidScaledSize(size, scale);
      assert.ok(Math.abs(drawn - 1.45) < 0.001, `${size} at ${scale}: ${drawn}`);
      assert.ok(line >= size * 1.45 - 0.001);
    }
  }
});
