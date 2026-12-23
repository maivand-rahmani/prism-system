#!/usr/bin/env node
/**
 * Install the packed native packages into a clean Expo project, check its types,
 * and bundle it with Metro for iOS and Android.
 *
 *   node quality/scripts/check-expo-consumer.mjs [--keep]
 *
 * The project also owns one additional component, copied from
 * `examples/habit-kit`, the way a product would keep its own.
 *
 * A bundle proves resolution, transforms, and boundaries. Nothing is drawn: no
 * simulator or device takes part.
 *
 * Network: one `npm install --ignore-scripts`. The project lives in TEMP and
 * shares nothing with the workspace install.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import {
  ROOT,
  createRunDirectory,
  packWorkspace,
  readJson,
  removeRunDirectory,
} from "../lib/packed.mjs";

/** The Expo SDK whose React and React Native match the versions Prism builds with. */
const EXPO_VERSION = "58.1.5";
const PLATFORMS = ["ios", "android"];
const REPORT = join(ROOT, "quality", "report", "expo-consumer.md");
const KIT = join(ROOT, "examples", "habit-kit");
/** Anything web-only that must never reach a phone. */
const WEB_ONLY =
  /node_modules\/(?:react-dom|next|@radix-ui|@prism-system\/ui-core|@prism-system\/ui-system-(?![\w-]*-native\/)[\w-]+)\/|\.css$/;

const keep = process.argv.includes("--keep");
const results = [];

function check(name, run) {
  try {
    run();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, detail: error.message });
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content, null, 2));
}

const appSource = `import { PrismProvider, resolveTextStyle, usePrismTheme } from "@prism-system/native-core";
import { DesignSystem } from "@prism-system/ui-system-plr-native";
import { systemPlrNativeTokens } from "@prism-system/ui-system-plr-native/tokens";
import { ScrollView, Text } from "react-native";
import { WeekStreakExample, WeekStreakSelectableExample } from "./src/week-streak/week-streak.example";

function Screen() {
  const theme = usePrismTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.colors.surface.canvas }}>
      <Text style={[resolveTextStyle(theme.tokens, { size: "xl" }, theme), { color: theme.colors.text.primary }]}>
        {DesignSystem.name}
      </Text>
      <WeekStreakExample />
      <WeekStreakSelectableExample />
    </ScrollView>
  );
}

export default function App() {
  return (
    <PrismProvider tokens={systemPlrNativeTokens}>
      <Screen />
    </PrismProvider>
  );
}
`;

function writeConsumer(directory, packages) {
  const { devDependencies } = readJson(join(ROOT, "packages", "native-core", "package.json"));
  const { devDependencies: root } = readJson(join(ROOT, "package.json"));
  const names = [
    "@prism-system/contract",
    "@prism-system/native-core",
    "@prism-system/ui-system-plr-native",
  ];
  const tarballs = Object.fromEntries(
    names.map((name) => [name, `file:${packages.get(name).tarball}`]),
  );
  write(join(directory, "package.json"), {
    name: "prism-expo-consumer",
    version: "1.0.0",
    private: true,
    main: "index.js",
    dependencies: {
      ...tarballs,
      expo: EXPO_VERSION,
      react: devDependencies.react,
      "react-native": devDependencies["react-native"],
    },
    devDependencies: {
      "@types/react": devDependencies["@types/react"],
      typescript: root.typescript,
    },
    overrides: tarballs,
  });
  write(join(directory, "app.json"), {
    expo: { name: "Prism consumer", slug: "prism-consumer", platforms: PLATFORMS },
  });
  write(
    join(directory, "index.js"),
    'import { registerRootComponent } from "expo";\nimport App from "./App";\n\nregisterRootComponent(App);\n',
  );
  write(join(directory, "App.tsx"), appSource);
  // Metro picks `.native` files by itself; TypeScript needs to be told.
  write(join(directory, "tsconfig.json"), {
    extends: "expo/tsconfig.base",
    compilerOptions: { strict: true, moduleSuffixes: [".native", ""] },
    include: ["App.tsx"],
  });
  cpSync(join(KIT, "src", "week-streak"), join(directory, "src", "week-streak"), {
    recursive: true,
  });
}

function listFiles(directory) {
  return existsSync(directory)
    ? readdirSync(directory, { recursive: true }).map((file) => join(directory, String(file)))
    : [];
}

function checkBundle(directory, platform) {
  const files = listFiles(join(directory, platform));
  const mapPath = files.find((file) => file.endsWith(".map"));
  assert(mapPath, "Metro wrote no source map");
  const { sources } = readJson(mapPath);
  const leaked = sources.filter((source) => WEB_ONLY.test(source));
  assert(leaked.length === 0, `web-only modules in the bundle: ${leaked.join(", ")}`);
  for (const expected of [
    "@prism-system/native-core/dist/theme/provider.js",
    "@prism-system/ui-system-plr-native/dist/tokens/index.js",
    "week-streak/week-streak.native.tsx",
  ]) {
    assert(
      sources.some((source) => source.endsWith(expected)),
      `${expected} is not in the bundle`,
    );
  }
  const code = files.find((file) => /\.(?:js|hbc)$/.test(file));
  assert(code && readFileSync(code).length > 0, "Metro wrote no bundle");
}

const runDirectory = createRunDirectory("expo");
try {
  const packages = packWorkspace(runDirectory);
  const consumer = join(runDirectory, "consumer");
  writeConsumer(consumer, packages);
  Object.assign(process.env, { CI: "1", EXPO_NO_TELEMETRY: "1", EXPO_OFFLINE: "1" });
  const run = (command, args) => runCommand(command, args, { cwd: consumer, timeout: 300_000 });
  const bin = (...path) => join(consumer, "node_modules", ...path);

  const install = run("npm", [
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    "--loglevel=error",
  ]);
  check("npm install from the packed tarballs", () =>
    assert(install.status === 0, `${install.stdout}\n${install.stderr}`),
  );
  check("the native install pulls in no web package", () => {
    const { packages: installed } = readJson(join(consumer, "package-lock.json"));
    const web = Object.keys(installed).filter((path) => WEB_ONLY.test(`${path}/`));
    assert(web.length === 0, web.join(", "));
  });

  const types = run(process.execPath, [bin("typescript", "bin", "tsc"), "--noEmit"]);
  check("strict type check of the project", () =>
    assert(types.status === 0, `${types.stdout}\n${types.stderr}`),
  );

  for (const platform of PLATFORMS) {
    const output = join("out", platform);
    const bundle = run(process.execPath, [
      bin("expo", "bin", "cli"),
      "export",
      "--platform",
      platform,
      "--source-maps",
      "--output-dir",
      output,
    ]);
    check(`${platform}: Metro bundle without web modules`, () => {
      assert(bundle.status === 0, `${bundle.stdout}\n${bundle.stderr}`);
      checkBundle(join(consumer, "out"), platform);
    });
  }
} finally {
  if (keep) process.stdout.write(`Kept ${runDirectory}\n`);
  else removeRunDirectory(runDirectory);
}

const lines = [
  "# Clean Expo consumer",
  "",
  ...results.map(
    ({ name, ok, detail }) => `- ${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n\n${detail}\n`}`,
  ),
  "- NOT CHECKED appearance and behavior on iOS and Android: no simulator or device",
];
mkdirSync(dirname(REPORT), { recursive: true });
writeFileSync(REPORT, `${lines.join("\n")}\n`);
process.stdout.write(`${lines.join("\n")}\n`);
if (results.some(({ ok }) => !ok)) process.exitCode = 1;
