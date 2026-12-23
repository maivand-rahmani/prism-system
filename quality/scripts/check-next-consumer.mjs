#!/usr/bin/env node
/**
 * Install the packed packages into a clean Next.js App Router project, build
 * it, serve it, and use every system in a real browser.
 *
 *   node quality/scripts/check-next-consumer.mjs [--keep] [--no-browser]
 *
 * `--no-browser` stops after the server markup and says so in the report.
 *
 * Network: one `npm install --ignore-scripts` with exact versions. The project
 * lives in TEMP and shares nothing with the workspace install.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import {
  ROOT,
  createRunDirectory,
  packWorkspace,
  readJson,
  registeredSystems,
  removeRunDirectory,
} from "../lib/packed.mjs";

const REPORT = join(ROOT, "quality", "report", "next-consumer.md");
const keep = process.argv.includes("--keep");
const useBrowser = !process.argv.includes("--no-browser");
const results = [];

async function check(name, run) {
  try {
    await run();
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
  writeFileSync(path, content);
}

/** Server page: tokens on the server, flat Card parts, and one client island. */
const serverPage = (system) => `import {
  Card, CardContent, CardHeader, CardTitle, Container, Heading, Text,
} from "${system.packageName}";
import { ${system.tokensExport} as tokens } from "${system.packageName}/tokens";
import manifest from "${system.packageName}/manifest";
import { Island } from "./island";

export default function Page() {
  return (
    <div className="${system.uiClass}">
      <Container>
        <Heading level={1}>{manifest.name}</Heading>
        <Text>{manifest.version}</Text>
        <Card>
          <CardHeader><CardTitle>Server card</CardTitle></CardHeader>
          <CardContent><Island /></CardContent>
        </Card>
        <output data-testid="token-groups">{Object.keys(tokens).length}</output>
      </Container>
    </div>
  );
}
`;

const clientIsland = (system) => `"use client";
import { useState } from "react";
import { Button, Dialog } from "${system.packageName}";

export function Island() {
  const [count, setCount] = useState(0);
  return (
    <>
      <Button type="button" onClick={() => setCount((value) => value + 1)}>
        {"Clicked " + count}
      </Button>
      <Dialog>
        <Dialog.Trigger type="button">Open dialog</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Client dialog</Dialog.Title>
          <Dialog.Description>From the packed package.</Dialog.Description>
        </Dialog.Content>
      </Dialog>
    </>
  );
}
`;

function writeConsumer(directory, packages, systems) {
  const app = readJson(join(ROOT, "apps", "showcase", "package.json"));
  const dependency = (name) => app.dependencies[name] ?? app.devDependencies[name];
  const tarball = (name) => `file:${packages.get(name).tarball}`;
  const foundation = ["@prism-system/contract", "@prism-system/ui-core"];
  const names = [...foundation, ...systems.map((system) => system.packageName)];
  const tarballs = Object.fromEntries(names.map((name) => [name, tarball(name)]));
  write(
    join(directory, "package.json"),
    JSON.stringify(
      {
        name: "prism-next-consumer",
        private: true,
        dependencies: {
          ...tarballs,
          next: dependency("next"),
          react: dependency("react"),
          "react-dom": dependency("react-dom"),
        },
        devDependencies: {
          "@types/node": dependency("@types/node"),
          "@types/react": dependency("@types/react"),
          "@types/react-dom": dependency("@types/react-dom"),
          typescript: dependency("typescript"),
        },
        // The unreleased foundation tarballs, never registry copies of the same range.
        overrides: Object.fromEntries(foundation.map((name) => [name, tarball(name)])),
      },
      null,
      2,
    ),
  );
  write(
    join(directory, "next.config.mjs"),
    "export default { outputFileTracingRoot: import.meta.dirname };\n",
  );
  write(
    join(directory, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        lib: ["dom", "dom.iterable", "es2022"],
        strict: true,
        noEmit: true,
        module: "esnext",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: "preserve",
        skipLibCheck: false,
        plugins: [{ name: "next" }],
      },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
      exclude: ["node_modules"],
    }),
  );
  write(
    join(directory, "app", "layout.tsx"),
    `export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
`,
  );
  for (const system of systems) {
    const route = join(directory, "app", system.id);
    write(
      join(route, "layout.tsx"),
      `import "${system.packageName}/styles.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
`,
    );
    write(join(route, "page.tsx"), serverPage(system));
    write(join(route, "island.tsx"), clientIsland(system));
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function withServer(directory, run) {
  const port = await freePort();
  const bin = join(directory, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(
    process.execPath,
    [bin, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { cwd: directory, stdio: "ignore", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } },
  );
  const exited = new Promise((resolve) => server.once("exit", resolve));
  try {
    const url = `http://127.0.0.1:${port}`;
    for (let attempt = 0; ; attempt += 1) {
      const up = await fetch(url).then(
        () => true,
        () => false,
      );
      if (up) break;
      assert(attempt < 60 && server.exitCode === null, "next start did not answer");
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    await run(url);
  } finally {
    server.kill("SIGTERM");
    await exited;
  }
}

async function checkMarkup(url, system) {
  const html = await fetch(`${url}/${system.id}`).then((response) => response.text());
  assert(html.includes("Server card"), "the server markup lacks the Card content");
  assert(/Clicked (?:<!-- -->)?0/.test(html), "the client island was not server-rendered");
}

async function checkInteraction(browser, url, system) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  try {
    await page.goto(`${url}/${system.id}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Clicked 0" }).click();
    await page.getByRole("button", { name: "Clicked 1" }).waitFor({ timeout: 5_000 });
    const styled = await page
      .getByRole("button", { name: "Clicked 1" })
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    assert(styled !== "rgba(0, 0, 0, 0)", "the primary Button has no background");
    await page.getByRole("button", { name: "Open dialog" }).click();
    await page.getByRole("dialog", { name: "Client dialog" }).waitFor({ timeout: 5_000 });
    assert(errors.length === 0, `browser errors: ${errors.join(" | ")}`);
  } finally {
    await page.close();
  }
}

const runDirectory = createRunDirectory("next");
try {
  const packages = packWorkspace(runDirectory);
  const systems = registeredSystems();
  const consumer = join(runDirectory, "consumer");
  writeConsumer(consumer, packages, systems);

  const install = runCommand(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"],
    { cwd: consumer, timeout: 300_000 },
  );
  await check("npm install from the packed tarballs", () => {
    assert(install.status === 0, `${install.stdout}\n${install.stderr}`);
    for (const system of systems) {
      const installed = join(consumer, "node_modules", system.packageName, "package.json");
      const { version } = readJson(installed);
      assert(version === system.version, `${system.packageName} resolved to ${version}`);
    }
  });
  await check("the web install pulls in no React Native or Expo", () => {
    const lock = readFileSync(join(consumer, "package-lock.json"), "utf8");
    const packagesInLock = Object.keys(JSON.parse(lock).packages);
    const native = packagesInLock.filter((path) =>
      /node_modules\/(?:react-native|expo|@react-native|@expo)(?:[-/]|$)/.test(path),
    );
    assert(native.length === 0, native.join(", "));
  });

  const next = join(consumer, "node_modules", "next", "dist", "bin", "next");
  const build = runCommand(process.execPath, [next, "build"], { cwd: consumer, timeout: 300_000 });
  await check("next build, type checks included", () => {
    assert(build.status === 0, `${build.stdout}\n${build.stderr}`);
  });
  if (existsSync(join(consumer, ".next", "BUILD_ID"))) {
    const browser = useBrowser ? await chromium.launch() : null;
    try {
      await withServer(consumer, async (url) => {
        for (const system of systems) {
          await check(`${system.id}: server markup`, () => checkMarkup(url, system));
          if (!browser) continue;
          await check(`${system.id}: hydration, styles, and a portal`, () =>
            checkInteraction(browser, url, system),
          );
        }
      });
    } finally {
      await browser?.close();
    }
  }
} finally {
  if (keep) process.stdout.write(`Kept ${runDirectory}\n`);
  else removeRunDirectory(runDirectory);
}

const failed = results.filter((result) => !result.ok);
const lines = [
  "# Clean Next.js consumer",
  "",
  ...results.map(
    ({ name, ok, detail }) => `- ${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n\n${detail}\n`}`,
  ),
  ...(useBrowser ? [] : ["- NOT CHECKED hydration, styles, and portals: run without a browser"]),
];
mkdirSync(dirname(REPORT), { recursive: true });
writeFileSync(REPORT, `${lines.join("\n")}\n`);
process.stdout.write(`${lines.join("\n")}\n`);
process.exitCode = failed.length === 0 ? 0 : 1;
