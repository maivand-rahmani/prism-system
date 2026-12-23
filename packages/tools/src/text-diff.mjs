/**
 * Unified line diffs for previewed file effects.
 *
 * Pure text work shared by the CLI (`--diff`), the TUI change preview, and the
 * operations facade. It never reads or writes a file: callers pass the exact
 * `before`/`after` content their plan already holds.
 */

const CONTEXT_LINES = 3;

/**
 * Above this many line comparisons the exact diff is skipped and the changed
 * region is reported as one replacement, so a generated file cannot stall a
 * preview. The result is still correct, only less granular.
 */
const MAX_COMPARISONS = 4_000_000;

const splitLines = (text) => {
  if (text === null || text === undefined || text === "") return [];
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
};

const endsWithoutNewline = (text) =>
  typeof text === "string" && text !== "" && !text.endsWith("\n");

/** Longest-common-subsequence operations for the region between equal ends. */
function diffMiddle(before, after) {
  const removed = before.map((text) => ({ type: "remove", text }));
  const added = after.map((text) => ({ type: "add", text }));
  if (before.length === 0 || after.length === 0) return [...removed, ...added];
  if (before.length * after.length > MAX_COMPARISONS) return [...removed, ...added];

  const width = after.length + 1;
  const lengths = new Uint32Array((before.length + 1) * width);
  for (let row = before.length - 1; row >= 0; row -= 1) {
    for (let column = after.length - 1; column >= 0; column -= 1) {
      lengths[row * width + column] =
        before[row] === after[column]
          ? lengths[(row + 1) * width + column + 1] + 1
          : Math.max(lengths[(row + 1) * width + column], lengths[row * width + column + 1]);
    }
  }
  const operations = [];
  let row = 0;
  let column = 0;
  while (row < before.length && column < after.length) {
    if (before[row] === after[column]) {
      operations.push({ type: "context", text: before[row] });
      row += 1;
      column += 1;
    } else if (lengths[(row + 1) * width + column] >= lengths[row * width + column + 1]) {
      operations.push(removed[row]);
      row += 1;
    } else {
      operations.push(added[column]);
      column += 1;
    }
  }
  return [...operations, ...removed.slice(row), ...added.slice(column)];
}

/** Every line of both texts as `context`, `remove`, or `add`, in file order. */
export function diffLines(before, after) {
  const left = splitLines(before);
  const right = splitLines(after);
  let start = 0;
  while (start < left.length && start < right.length && left[start] === right[start]) start += 1;
  let end = 0;
  while (
    end < left.length - start &&
    end < right.length - start &&
    left[left.length - 1 - end] === right[right.length - 1 - end]
  ) {
    end += 1;
  }
  const context = (text) => ({ type: "context", text });
  return [
    ...left.slice(0, start).map(context),
    ...diffMiddle(left.slice(start, left.length - end), right.slice(start, right.length - end)),
    ...left.slice(left.length - end).map(context),
  ];
}

/** Group operations into hunks with line numbers and surrounding context. */
function toHunks(operations) {
  const hunks = [];
  let current = null;
  let beforeLine = 1;
  let afterLine = 1;
  operations.forEach((operation, index) => {
    if (operation.type !== "context") {
      const from = Math.max(0, index - CONTEXT_LINES);
      if (current === null || from > current.end) {
        const lead = operations.slice(from, index).filter((item) => item.type === "context");
        current = {
          start: from,
          end: index,
          beforeStart: beforeLine - lead.length,
          afterStart: afterLine - lead.length,
        };
        hunks.push(current);
      }
      current.end = Math.min(operations.length, index + 1 + CONTEXT_LINES);
    }
    if (operation.type !== "add") beforeLine += 1;
    if (operation.type !== "remove") afterLine += 1;
  });
  return hunks.map((hunk) => {
    const lines = operations.slice(hunk.start, hunk.end);
    return {
      beforeStart: hunk.beforeStart,
      beforeCount: lines.filter((item) => item.type !== "add").length,
      afterStart: hunk.afterStart,
      afterCount: lines.filter((item) => item.type !== "remove").length,
      lines,
    };
  });
}

const PREFIX = Object.freeze({ context: " ", remove: "-", add: "+" });

const range = (start, count) =>
  `${count === 0 ? start - 1 : start}${count === 1 ? "" : `,${count}`}`;

/**
 * A standard unified diff, or an empty string when the content is identical.
 * A `null` side means the file does not exist there and is shown as `/dev/null`.
 */
export function unifiedDiff({ path, before, after }) {
  if (before === after) return "";
  const output = [
    `--- ${before === null ? "/dev/null" : path}`,
    `+++ ${after === null ? "/dev/null" : path}`,
  ];
  const hunks = toHunks(diffLines(before, after));
  for (const hunk of hunks) {
    output.push(
      `@@ -${range(hunk.beforeStart, hunk.beforeCount)} +${range(hunk.afterStart, hunk.afterCount)} @@`,
    );
    for (const item of hunk.lines) output.push(`${PREFIX[item.type]}${item.text}`);
  }
  if (endsWithoutNewline(before) !== endsWithoutNewline(after)) {
    const side = endsWithoutNewline(before) ? "before" : "after";
    output.push(`\\ No newline at end of file (${side})`);
  }
  return `${output.join("\n")}\n`;
}

/** Added/removed line counts for a compact change summary. */
export function diffStat(before, after) {
  const operations = before === after ? [] : diffLines(before, after);
  return {
    added: operations.filter((item) => item.type === "add").length,
    removed: operations.filter((item) => item.type === "remove").length,
  };
}

/** The file effects a structured plan or result carries, whatever its command. */
export function plannedFileEffects(result) {
  const plan = result?.plan;
  return [
    ...(Array.isArray(result?.plannedChanges) ? result.plannedChanges : []),
    ...(Array.isArray(plan?.files) ? plan.files : []),
    ...(typeof plan?.cssPath === "string" ? [{ ...plan, path: plan.cssPath, kind: "css" }] : []),
  ];
}

const isText = (value) => typeof value === "string" || value === null;

/**
 * Every changed file effect inside a plan or a list of planned changes, as
 * `{ path, kind, diff, added, removed }`. Effects without exact content (a
 * dependency command, for example) are skipped rather than described as files.
 */
export function collectFileDiffs(effects) {
  const seen = new Set();
  const diffs = [];
  for (const effect of Array.isArray(effects) ? effects : []) {
    if (effect === null || typeof effect !== "object") continue;
    if (typeof effect.path !== "string" || seen.has(effect.path)) continue;
    if (!isText(effect.before) || !isText(effect.after) || effect.before === effect.after) continue;
    seen.add(effect.path);
    diffs.push({
      path: effect.path,
      kind: effect.fileKind ?? effect.kind ?? "file",
      ...diffStat(effect.before, effect.after),
      diff: unifiedDiff(effect),
    });
  }
  return diffs;
}
