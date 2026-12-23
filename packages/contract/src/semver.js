/**
 * An exact `major.minor.patch` version with optional prerelease and build
 * identifiers, as semver.org defines it. Ranges, tags, and `v1.2.3` never match.
 */
export const EXACT_SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isExactSemver(value) {
  return typeof value === "string" && EXACT_SEMVER_PATTERN.test(value);
}
