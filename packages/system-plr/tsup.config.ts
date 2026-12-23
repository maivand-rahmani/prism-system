import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { defineConfig, type Options } from "tsup";

type PluginBuild = Parameters<NonNullable<Options["esbuildPlugins"]>[number]["setup"]>[0];
type Plugin = NonNullable<Options["plugins"]>[number];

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

/** The root re-exports the server-safe token module instead of carrying a copy. */
const sharedTokens = {
  name: "shared-tokens",
  setup(build: PluginBuild) {
    build.onResolve({ filter: /^\.\/tokens\/index\.js$/ }, () => ({
      path: "./tokens/index.mjs",
      external: true,
    }));
  },
};

/** Entries that only list exports; every other module of the ES build is a client module. */
const exportLists = ["dist/index.mjs", "dist/icons/index.mjs", "dist/product/index.mjs"];

/**
 * Next.js finds the client code of a page in two ways. Turbopack follows a list of exports to
 * the modules in use, but ships a whole entry that opens with `"use client"`. webpack ships
 * every module that a list names, but only the used exports of a client entry. So each list
 * has a `client` twin, and package.json offers it under the `webpack` condition.
 */
const clientModules: Plugin = {
  name: "client-modules",
  renderChunk(code, { path }) {
    if (exportLists.some((list) => path.replaceAll("\\", "/").endsWith(list))) return undefined;
    return { code: `"use client";\n${code}` };
  },
  buildEnd() {
    for (const list of exportLists) {
      const twin = list.replace("index.mjs", "client.mjs");
      writeFileSync(twin, `"use client";\n${readFileSync(list, "utf8")}`);
    }
  },
};

/**
 * Components create contexts at module evaluation and use React hooks, so they are client
 * modules: a React Server Component imports and renders them as client references. The
 * CommonJS bundle is one file and opens with `"use client"` as a whole; the ES build marks
 * each module. Both are written explicitly, because esbuild drops directives when bundling.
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
    plugins: [clientModules],
    esbuildPlugins: [withoutStyles, sharedTokens],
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
