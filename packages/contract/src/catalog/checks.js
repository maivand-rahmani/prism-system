/** Small shape checks shared by the manifest and recipe validators. */

/** @import { CatalogIssue } from "./types.js" */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isPackagePath(value) {
  return isText(value) && /^\.\/(?!.*(?:^|\/)\.\.(?:\/|$)).+/.test(value);
}

/** An issue collector bound to one document. */
export class Checker {
  constructor() {
    /** @type {CatalogIssue[]} */
    this.issues = [];
  }

  /**
   * @param {string} path
   * @param {string} message
   */
  add(path, message) {
    this.issues.push({ path, message: path ? `"${path}" ${message}` : message });
  }

  /**
   * Record an issue unless `condition` holds; returns the condition.
   *
   * @param {boolean} condition
   * @param {string} path
   * @param {string} message
   */
  expect(condition, path, message) {
    if (!condition) this.add(path, message);
    return condition;
  }

  /**
   * An object with exactly the known fields. Returns `null` when it is not one.
   *
   * @param {unknown} value
   * @param {string} path
   * @param {{ required: readonly string[], optional?: readonly string[] }} fields
   * @returns {Record<string, unknown> | null}
   */
  object(value, path, { required, optional = [] }) {
    if (!isPlainObject(value)) {
      this.add(path, path ? "must be an object." : "The document must be a JSON object.");
      return null;
    }
    const at = path ? `${path}.` : "";
    for (const key of Object.keys(value)) {
      this.expect(
        required.includes(key) || optional.includes(key),
        `${at}${key}`,
        "is not a known field.",
      );
    }
    for (const key of required) this.expect(key in value, `${at}${key}`, "is required.");
    return value;
  }

  /**
   * An array of unique non-empty strings, optionally from a closed vocabulary.
   * With `ordered`, the names must also follow the vocabulary's own order.
   *
   * @param {unknown} value
   * @param {string} path
   * @param {{ allowed?: readonly string[], ordered?: boolean, nonEmpty?: boolean }} [options]
   * @returns {string[]}
   */
  names(value, path, { allowed, ordered = false, nonEmpty = false } = {}) {
    if (value === undefined) return [];
    if (!Array.isArray(value) || !value.every(isText) || new Set(value).size !== value.length) {
      this.add(path, "must be an array of unique non-empty strings.");
      return [];
    }
    /** @type {string[]} */
    const names = value;
    if (nonEmpty) this.expect(names.length > 0, path, "must not be empty.");
    if (allowed) {
      const unknown = names.filter((name) => !allowed.includes(name));
      if (unknown.length > 0) {
        this.add(path, `has unknown value(s): ${unknown.join(", ")}.`);
      } else if (ordered) {
        const canonical = allowed.filter((name) => names.includes(name));
        this.expect(
          names.every((name, index) => name === canonical[index]),
          path,
          `must follow the canonical order: ${canonical.join(", ")}.`,
        );
      }
    }
    return names;
  }
}
