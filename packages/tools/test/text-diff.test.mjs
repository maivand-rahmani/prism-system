import assert from "node:assert/strict";
import { test } from "node:test";

import { collectFileDiffs, diffLines, diffStat, unifiedDiff } from "../src/text-diff.mjs";

const numbered = (count) => Array.from({ length: count }, (_, index) => `line ${index + 1}`);
const text = (lines) => `${lines.join("\n")}\n`;

/** Rebuild one side of a diff, so correctness is checked independently of layout. */
const side = (operations, dropped) =>
  operations.filter((item) => item.type !== dropped).map((item) => item.text);

test("a unified diff keeps context, line numbers, and separate hunks", () => {
  const before = numbered(20);
  const after = [...before];
  after[1] = "changed 2";
  after.splice(17, 1);
  const diff = unifiedDiff({ path: "a.txt", before: text(before), after: text(after) });
  assert.match(
    diff,
    /^--- a\.txt\n\+\+\+ a\.txt\n@@ -1,5 \+1,5 @@\n line 1\n-line 2\n\+changed 2\n/,
  );
  assert.match(diff, /@@ -15,6 \+15,5 @@\n line 15\n line 16\n line 17\n-line 18\n line 19\n/);
  assert.doesNotMatch(diff, /line 10/);
});

test("created, removed, and identical files are explicit", () => {
  assert.equal(unifiedDiff({ path: "a", before: "x\n", after: "x\n" }), "");
  const created = unifiedDiff({ path: "a", before: null, after: "x\ny\n" });
  assert.equal(created, "--- /dev/null\n+++ a\n@@ -0,0 +1,2 @@\n+x\n+y\n");
  assert.match(
    unifiedDiff({ path: "a", before: "x\n", after: null }),
    /\+\+\+ \/dev\/null\n@@ -1 \+0,0 @@\n-x/,
  );
  assert.match(unifiedDiff({ path: "a", before: "x", after: "x\n" }), /No newline at end of file/);
});

test("operations always reproduce both sides", () => {
  const words = ["a", "b", "c", "d"];
  let seed = 7;
  const next = (limit) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % limit;
  };
  for (let round = 0; round < 200; round += 1) {
    const before = Array.from({ length: next(12) }, () => words[next(4)]);
    const after = Array.from({ length: next(12) }, () => words[next(4)]);
    const operations = diffLines(
      before.length ? text(before) : "",
      after.length ? text(after) : "",
    );
    assert.deepEqual(side(operations, "add"), before);
    assert.deepEqual(side(operations, "remove"), after);
  }
});

test("only effects with exact content become file diffs", () => {
  const diffs = collectFileDiffs([
    { kind: "dependency", command: { args: [] } },
    { kind: "css", path: "a.css", before: "a\n", after: "b\n" },
    { kind: "css", path: "a.css", before: "a\n", after: "c\n" },
    { kind: "root-agents", path: "AGENTS.md", before: "same\n", after: "same\n" },
    null,
  ]);
  assert.deepEqual(
    diffs.map(({ path, added, removed }) => ({ path, added, removed })),
    [{ path: "a.css", added: 1, removed: 1 }],
  );
  assert.deepEqual(diffStat(null, "x\ny\n"), { added: 2, removed: 0 });
});
