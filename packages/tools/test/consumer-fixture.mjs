/**
 * Disposable consumers, a local fake registry, and fake package managers for
 * tests of the published `prism-ds` executable. No public network and no real
 * npm/pnpm run is involved.
 */

import { spawn } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { currentManifest, readJson, repoRoot } from "./manifest-fixture.mjs";

export const BIN_PATH = join(repoRoot, "packages", "tools", "bin", "prism-ds.mjs");

export const SYSTEM_A = currentManifest(
  readJson(join(repoRoot, "packages", "system-a", "design-system.json")),
);

export function writeFile(root, relative, content) {
  const path = join(root, relative);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf8");
  return path;
}

const writeJson = (root, relative, value) =>
  writeFile(root, relative, `${JSON.stringify(value, null, 2)}\n`);

export function temporaryDirectory(t, prefix = "prism-cli-") {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));
  return root;
}

/** Write the installed form of a system under a consumer's `node_modules`. */
export function installSystem(root, manifest) {
  const base = join("node_modules", ...manifest.package.split("/"));
  writeJson(root, join(base, "package.json"), {
    name: manifest.package,
    version: manifest.version,
    exports: {
      "./manifest": "./design-system.json",
      ...(manifest.platform === "native"
        ? {}
        : { "./tailwind.css": "./dist/tailwind.css", "./styles.css": "./dist/index.css" }),
      ...(manifest.exports?.["./icons"] ? { "./icons": manifest.exports["./icons"] } : {}),
    },
  });
  writeJson(root, join(base, "design-system.json"), manifest);
  const icons = manifest.exports?.["./icons"];
  const iconTarget = typeof icons === "string" ? icons : (icons?.import ?? icons?.default);
  if (iconTarget) writeFile(root, join(base, iconTarget), "/* icons */\n");
  if (manifest.platform === "native") return;
  writeFile(root, join(base, "dist/tailwind.css"), "/* tailwind bridge */\n");
  writeFile(root, join(base, "dist/index.css"), "/* styles */\n");
}

/**
 * A consumer project. `declared` lists the system in `package.json`, `installed`
 * writes it under `node_modules`, and `connected` adds the configuration.
 */
export function createConsumer(
  t,
  {
    manifest = SYSTEM_A,
    declared = true,
    installed = true,
    connected = false,
    css = null,
    manager = "npm@10.0.0",
  } = {},
) {
  const root = temporaryDirectory(t);
  writeJson(root, "package.json", {
    name: "consumer-app",
    version: "0.0.0",
    private: true,
    ...(manager === null ? {} : { packageManager: manager }),
    dependencies: {
      ...(declared ? { [manifest.package]: manifest.version } : {}),
      ...(css === null ? {} : { tailwindcss: "4.1.0" }),
    },
    ...(connected
      ? {
          designSystem: {
            schemaVersion: 1,
            package: manifest.package,
            version: manifest.version,
            strict: true,
          },
        }
      : {}),
  });
  if (installed) installSystem(root, manifest);
  if (css !== null) {
    writeFile(root, "src/app.css", css);
    writeJson(root, "node_modules/tailwindcss/package.json", {
      name: "tailwindcss",
      version: "4.1.0",
      exports: { ".": "./index.css", "./package.json": "./package.json" },
    });
    writeFile(root, "node_modules/tailwindcss/index.css", "/* tailwind */\n");
  }
  return root;
}

/** Every file with its content, for "nothing was written" assertions. */
export function snapshot(root) {
  const files = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else files.push([path, readFileSync(path, "utf8")]);
    }
  };
  walk(root);
  return files.sort(([a], [b]) => (a < b ? -1 : 1));
}

function tarball(files) {
  const chunks = [];
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, "utf8");
    const header = Buffer.alloc(512);
    header.write(name, 0, "utf8");
    header.write("0000644\0", 100, "ascii");
    header.write(`${data.length.toString(8).padStart(11, "0")}\0`, 124, "ascii");
    header.write("        ", 148, "ascii");
    header.write("0", 156, "ascii");
    header.write("ustar\0", 257, "ascii");
    header.write("00", 263, "ascii");
    let checksum = 0;
    for (const byte of header) checksum += byte;
    header.write(`${checksum.toString(8).padStart(6, "0")}\0 `, 148, "ascii");
    chunks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  return gzipSync(Buffer.concat([...chunks, Buffer.alloc(1024)]));
}

/** Serve one published manifest from 127.0.0.1; any other package answers 404. */
export async function startRegistry(t, manifest = SYSTEM_A) {
  const archive = tarball({ "package/design-system.json": JSON.stringify(manifest) });
  let base = "";
  const server = createServer((request, response) => {
    if (request.url.endsWith(".tgz")) {
      response.writeHead(200, { "content-type": "application/octet-stream" });
      response.end(archive);
      return;
    }
    if (decodeURIComponent(request.url) !== `/${manifest.package}`) {
      response.writeHead(404);
      response.end();
      return;
    }
    const metadata = {
      name: manifest.package,
      version: manifest.version,
      prismSystem: { contractVersion: manifest.contractVersion },
      exports: { "./manifest": "./design-system.json" },
      dist: { tarball: `${base}/package.tgz` },
    };
    response.writeHead(200, { "content-type": "application/json" });
    response.end(
      JSON.stringify({
        name: manifest.package,
        "dist-tags": { latest: manifest.version },
        versions: { [manifest.version]: metadata },
      }),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return base;
}

/**
 * Put a fake `npm` first on PATH. `script` is the body of a Node program that
 * runs in the consumer directory in place of the package manager.
 */
export function fakeNpm(t, script) {
  const directory = temporaryDirectory(t, "prism-npm-");
  const path = writeFile(directory, "npm", `#!${process.execPath}\n${script}\n`);
  chmodSync(path, 0o755);
  return { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
}

/** Run the real executable and capture both streams and the exit code. */
export function runBin(args, { cwd = repoRoot, env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN_PATH, ...args], {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => (stdout += chunk));
    child.stderr.setEncoding("utf8").on("data", (chunk) => (stderr += chunk));
    child.on("error", reject);
    child.on("close", (exitCode) => resolve({ stdout, stderr, exitCode }));
  });
}
