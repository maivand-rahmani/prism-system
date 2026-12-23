import assert from "node:assert/strict";
import { test } from "node:test";
import { compareBudgets, suggestBudget } from "./bundle-size.mjs";

test("a size within its budget passes and is still listed", () => {
  const { failures, rows } = compareBudgets({ a: { css: 90 } }, { a: { css: 100 } });
  assert.deepEqual(failures, []);
  assert.deepEqual(rows, [{ id: "a", metric: "css", actual: 90, limit: 100 }]);
});

test("growth, a missing budget, and a stale budget each fail", () => {
  assert.match(compareBudgets({ a: { css: 101 } }, { a: { css: 100 } }).failures[0], /exceeds/);
  assert.match(compareBudgets({ a: { css: 1 } }, {}).failures[0], /has no budget/);
  assert.match(compareBudgets({}, { a: { css: 1 } }).failures[0], /never measured/);
});

test("suggested budgets leave headroom and round up", () => {
  assert.equal(suggestBudget(1000), 1280);
  assert.ok(suggestBudget(256) > 256);
});
