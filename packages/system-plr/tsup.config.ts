import { readdirSync } from "node:fs";
import { defineConfig, type Options } from "tsup";

type PluginBuild = Parameters<NonNullable<Options["esbuildPlugins"]>[number]["setup"]>[0];

/** One ES module per component, icon, and product file, so an application ships only what it imports. */
const componentEntries = Object.fromEntries(
  readdirSync("src/components", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => [`components/${name}`, `src/components/${name}/index.ts`]),
);

const iconEntries = Object.fromEntries(
  readdirSync("src/icons")
    .filter((file) => /^[A-Z]\w*\.tsx$/.test(file))
    .map((file) => [`icons/${file.slice(0, -4)}`, `src/icons/${file}`]),
);

const productEntries = Object.fromEntries(
  readdirSync("src/custom/product")
    .filter((file) => /\.tsx?$/.test(file) && file !== "index.ts")
    .map((file) => [`product/${file.replace(/\.tsx?$/, "")}`, `src/custom/product/${file}`]),
);

/** The stylesheet is built once, with the CommonJS bundle; the modules leave it out. */
const withoutStyles = {
  name: "without-styles",
  setup(build: PluginBuild) {
    build.onResolve({ filter: /\.css$/ }, () => ({ path: "styles", namespace: "without-styles" }));
    build.onLoad({ filter: /.*/, namespace: "without-styles" }, () => ({ contents: "" }));
  },
};

/**
 * The package root is a client entry. Components create contexts at module
 * evaluation and use React hooks, so the published bundle must open with a
 * top-level `"use client"` directive for Next.js App Router: a React Server
 * Component may then import and render the components as client references.
 * The `banner` option is authoritative — esbuild drops directives when bundling
 * and its entry-directive preservation may change, so the directive is emitted
 * explicitly for both ESM and CJS.
 *
 * `./tokens` is plain generated data and must stay server-safe, so it builds
 * separately, without the banner. The icon catalog is a client entry because
 * its components forward refs; it keeps the banner. `dist/` is cleaned once by
 * the build script: a per-config `clean` would delete the other config's
 * declaration files, because the configs build in parallel.
 *
 * Bounded additional entrypoints: declare an extra config object only when the
 * real source module exists; never create empty motion/custom placeholder
 * modules. tsup externalizes package.json dependencies and peerDependencies by
 * default, so an optional peer used only by one entrypoint never enters the
 * root or `./tokens` JS/DTS. For example, a shipped
 * `src/custom/keyboard-scene/index.ts` entry means:
 *
 *   {
 *     entry: { "custom/keyboard-scene": "src/custom/keyboard-scene/index.ts" },
 *     format: ["esm", "cjs"],
 *     dts: true,
 *     clean: false,
 *     banner: { js: '"use client";' },
 *   },
 *
 * added to this array together with the matching `package.json` exports entry
 * and the `design-system.source.json` `entrypoints` declaration. Client
 * entrypoints keep the banner; server-safe data subpaths build without it. The
 * root entry, `./tokens`, the icon catalog, and `./product` are the built entries.
 */
export default defineConfig([
  {
    entry: { index: "src/index.ts" },
    format: ["cjs"],
    dts: true,
    clean: false,
    banner: { js: '"use client";' },
  },
  {
    entry: {
      index: "src/index.ts",
      "design-system": "src/design-system.ts",
      ...componentEntries,
      "icons/index": "src/icons/index.ts",
      ...iconEntries,
      "product/index": "src/custom/product/index.ts",
      ...productEntries,
    },
    format: ["esm"],
    splitting: true,
    dts: false,
    clean: false,
    banner: { js: '"use client";' },
    esbuildPlugins: [withoutStyles],
    esbuildOptions(options) {
      options.chunkNames = "chunks/[name]-[hash]";
    },
  },
  {
    entry: { "tokens/index": "src/tokens/index.ts" },
    format: ["esm", "cjs"],
    dts: true,
    clean: false,
  },
  {
    entry: { "icons/index": "src/icons/index.ts" },
    format: ["cjs"],
    dts: true,
    clean: false,
    banner: { js: '"use client";' },
  },
  {
    entry: { "product/index": "src/custom/product/index.ts" },
    format: ["cjs"],
    dts: true,
    clean: false,
    banner: { js: '"use client";' },
  },
]);
