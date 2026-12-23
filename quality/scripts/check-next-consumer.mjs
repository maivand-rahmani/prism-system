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
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import { gzipBytes } from "../lib/bundle-size.mjs";
import { assert, assertSucceeded, createReport, npmInstall, write } from "../lib/consumer.mjs";
import {
  ROOT,
  createRunDirectory,
  packWorkspace,
  readJson,
  registeredSystems,
  removeRunDirectory,
} from "../lib/packed.mjs";

const keep = process.argv.includes("--keep");
const useBrowser = !process.argv.includes("--no-browser");
/** What one component may add to an empty page. A whole system is about 66 to 97 KB. */
const SMALL_PAGE_LIMIT = 24 * 1024;
/** Both bundlers of Next.js: they find the client code of a server page differently. */
const BUNDLERS = [
  { name: "webpack", flags: [] },
  { name: "Turbopack", flags: ["--turbopack"] },
];
const report = createReport("Clean Next.js consumer", "next-consumer.md");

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

/** A server page that uses one component. */
const smallPage = (system) => `import { Button } from "${system.packageName}";

export default function Page() {
  return <Button type="button">Alone</Button>;
}
`;

/** Compressed size of every script a prerendered page loads. */
function pageScriptBytes(consumer, route) {
  const html = readFileSync(join(consumer, ".next", "server", "app", `${route}.html`), "utf8");
  const scripts = new Set(html.match(/static\/chunks\/[^"\\]+?\.js/g));
  return [...scripts]
    .map((file) => gzipBytes(readFileSync(join(consumer, ".next", decodeURIComponent(file)))))
    .reduce((sum, bytes) => sum + bytes, 0);
}

const RECIPES_PACKAGE = "@prism-system/recipes";

/** The recipe on screen; a system without `Alert`, like a new one, does not fit it. */
const SHOWN_RECIPE = "contact-form";

/** One recipe on screen and every other one in the build, as a product would copy them. */
const recipePage = (recipes) => `import { ContactScreen } from "./screen";
${recipes.map(({ id, component }) => `import { ${component} } from "./${id}/${id}";`).join("\n")}

const copied = [${recipes.map(({ component }) => component).join(", ")}];

export default function Page() {
  return (
    <main>
      <ContactScreen />
      <output data-testid="copied">{copied.length}</output>
    </main>
  );
}
`;

const recipeScreen = `"use client";
import { ContactForm, contactFormLabels } from "./contact-form/contact-form";

export function ContactScreen() {
  return (
    <ContactForm
      topics={[{ value: "idea", label: "An idea" }]}
      labels={contactFormLabels}
      onSubmit={async () => {}}
    />
  );
}
`;

const emptyScreen = "export const ContactScreen = () => null;\n";

/** Copy every recipe that fits each system out of the installed recipe package. */
async function writeRecipes(directory, systems) {
  const installed = (name, path) =>
    import(pathToFileURL(join(directory, "node_modules", name, path)).href);
  const { loadRecipeSource, recipes } = await installed(RECIPES_PACKAGE, "dist/index.js");
  const { createCatalog } = await installed("@prism-system/contract", "dist/catalog/index.js");
  const copied = {};
  for (const system of systems) {
    const manifest = readJson(
      join(directory, "node_modules", system.packageName, "design-system.json"),
    );
    const ready = createCatalog({ manifests: [manifest], recipes })
      .recipes.filter(({ compatibility }) => compatibility.some(({ status }) => status === "ready"))
      .map(({ id, platforms }) => ({ id, component: platforms.web.export }));
    const route = join(directory, "app", system.id, "recipes");
    for (const { id } of ready) {
      for (const { name, code } of await loadRecipeSource(id, {
        systemPackage: system.packageName,
      })) {
        write(join(route, id, name), code);
      }
    }
    write(join(route, "page.tsx"), recipePage(ready));
    const showsForm = ready.some(({ id }) => id === SHOWN_RECIPE);
    write(join(route, "screen.tsx"), showsForm ? recipeScreen : emptyScreen);
    copied[system.id] = { count: ready.length, showsForm };
  }
  return copied;
}

function writeConsumer(directory, packages, systems) {
  const app = readJson(join(ROOT, "apps", "showcase", "package.json"));
  const dependency = (name) => app.dependencies[name] ?? app.devDependencies[name];
  const tarball = (name) => `file:${packages.get(name).tarball}`;
  const foundation = ["@prism-system/contract", "@prism-system/ui-core"];
  const names = [...foundation, RECIPES_PACKAGE, ...systems.map((system) => system.packageName)];
  const tarballs = Object.fromEntries(names.map((name) => [name, tarball(name)]));
  write(join(directory, "package.json"), {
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
  });
  write(
    join(directory, "next.config.mjs"),
    "export default { outputFileTracingRoot: import.meta.dirname };\n",
  );
  write(join(directory, "tsconfig.json"), {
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
  });
  write(
    join(directory, "app", "layout.tsx"),
    `export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
`,
  );
  write(
    join(directory, "app", "empty", "page.tsx"),
    "export default function Page() {\n  return <p>Empty</p>;\n}\n",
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
    write(join(route, "small", "page.tsx"), smallPage(system));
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

  const install = npmInstall(consumer);
  await report.check("npm install from the packed tarballs", () => {
    assertSucceeded(install);
    for (const system of systems) {
      const installed = join(consumer, "node_modules", system.packageName, "package.json");
      const { version } = readJson(installed);
      assert(version === system.version, `${system.packageName} resolved to ${version}`);
    }
  });
  await report.check("the web install pulls in no React Native or Expo", () => {
    const lock = readFileSync(join(consumer, "package-lock.json"), "utf8");
    const packagesInLock = Object.keys(JSON.parse(lock).packages);
    const native = packagesInLock.filter((path) =>
      /node_modules\/(?:react-native|expo|@react-native|@expo)(?:[-/]|$)/.test(path),
    );
    assert(native.length === 0, native.join(", "));
  });

  let copied = {};
  await report.check("every matching recipe is copied from its package", async () => {
    copied = await writeRecipes(consumer, systems);
    for (const system of systems) {
      assert(copied[system.id].count > 0, `${system.id} has no recipe`);
    }
  });

  const next = join(consumer, "node_modules", "next", "dist", "bin", "next");
  const browser = useBrowser ? await chromium.launch() : null;
  try {
    for (const { name, flags } of BUNDLERS) {
      rmSync(join(consumer, ".next"), { recursive: true, force: true });
      const build = runCommand(process.execPath, [next, "build", ...flags], {
        cwd: consumer,
        timeout: 300_000,
      });
      await report.check(`${name}: next build, type checks included`, () => assertSucceeded(build));
      if (!existsSync(join(consumer, ".next", "BUILD_ID"))) continue;
      const empty = pageScriptBytes(consumer, "empty");
      for (const { id } of systems) {
        await report.check(`${name}, ${id}: a server page ships only the Button it uses`, () => {
          const added = pageScriptBytes(consumer, `${id}/small`) - empty;
          assert(added < SMALL_PAGE_LIMIT, `one Button adds ${added} bytes`);
        });
      }
      await withServer(consumer, async (url) => {
        for (const system of systems) {
          const label = `${name}, ${system.id}`;
          await report.check(`${label}: server markup`, () => checkMarkup(url, system));
          const { count, showsForm } = copied[system.id];
          await report.check(`${label}: ${count} copied recipes`, async () => {
            const html = await fetch(`${url}/${system.id}/recipes`).then((answer) => answer.text());
            assert(
              html.includes("</form>") === showsForm,
              "the copied contact form was not server-rendered",
            );
            assert(
              html.includes(`data-testid="copied">${count}<`),
              "a copied recipe is missing from the build",
            );
          });
          if (!browser) continue;
          await report.check(`${label}: hydration, styles, and a portal`, () =>
            checkInteraction(browser, url, system),
          );
        }
      });
    }
  } finally {
    await browser?.close();
  }
} finally {
  if (keep) process.stdout.write(`Kept ${runDirectory}\n`);
  else removeRunDirectory(runDirectory);
}

if (!useBrowser) report.notChecked("hydration, styles, and portals: run without a browser");
report.finish();
