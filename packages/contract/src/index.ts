/**
 * @prism-system/contract — the platform-neutral half of Prism.
 *
 * Component and icon vocabulary, platform expectations, shared semantic props,
 * and exact versions. It has no runtime dependency and imports neither the DOM, CSS, Radix,
 * nor React Native, so web packages, native packages, the CLI, MCP, Studio, and
 * maintainer scripts can all read the same definitions.
 *
 * The token engine lives at `@prism-system/contract/tokens`, and the shared
 * catalog shape at `@prism-system/contract/catalog`.
 */
export * from "./components.js";
export * from "./icons.js";
export * from "./platforms.js";
export * from "./props.js";
export * from "./semver.js";
