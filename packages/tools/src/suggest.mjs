/**
 * Closest-match suggestions for mistyped commands, options, and catalog names.
 *
 * Pure string work: no imports, no I/O. A suggestion is only ever offered in an
 * error message; nothing in this package acts on a guessed name.
 */

/** Damerau-Levenshtein distance (optimal string alignment) for short names. */
export function editDistance(left, right) {
  const a = String(left);
  const b = String(right);
  let beforePrevious = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      let distance = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + cost,
      );
      const transposed =
        row > 1 && column > 1 && a[row - 1] === b[column - 2] && a[row - 2] === b[column - 1];
      if (transposed) distance = Math.min(distance, beforePrevious[column - 2] + 1);
      current.push(distance);
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length];
}

const normalize = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

/**
 * Up to `limit` candidates close to `value`, best first. A candidate qualifies by
 * containing the value (three characters or more) or by a small edit distance
 * relative to its length, so an unrelated name is never suggested.
 */
export function closestMatches(value, candidates, limit = 3) {
  const wanted = normalize(value ?? "");
  if (wanted === "") return [];
  const ranked = [];
  for (const candidate of new Set(candidates)) {
    const name = normalize(candidate);
    const distance = editDistance(wanted, name);
    const tolerance = Math.max(1, Math.floor(Math.min(wanted.length, name.length) / 3));
    const contains = wanted.length >= 3 && (name.includes(wanted) || wanted.includes(name));
    if (distance > tolerance && !contains) continue;
    ranked.push({ candidate, score: distance <= tolerance ? distance : tolerance + distance });
  }
  ranked.sort((a, b) => a.score - b.score || String(a.candidate).localeCompare(b.candidate));
  return ranked.slice(0, limit).map((entry) => entry.candidate);
}

/** ` Did you mean "Button"?`, or an empty string when nothing is close. */
export function didYouMean(value, candidates) {
  const matches = closestMatches(value, candidates);
  if (matches.length === 0) return "";
  const quoted = matches.map((match) => `"${match}"`);
  const list =
    quoted.length === 1 ? quoted[0] : `${quoted.slice(0, -1).join(", ")} or ${quoted.at(-1)}`;
  return ` Did you mean ${list}?`;
}
