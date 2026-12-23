#!/usr/bin/env node
/**
 * Publish every new package version to npm, dependencies first.
 *
 *   node scripts/publish-packages.mjs [--check]
 *
 * `changeset publish` starts all packages at once and keeps going when one fails, so a
 * system could reach npm before the package it depends on. This script publishes one
 * package at a time in dependency order and stops at the first failure: whatever is on
 * npm can always be installed.
 *
 * Nothing is published unless npm already knows every name. GitHub's trusted publishing
 * works only for a package that exists, so a new one needs a first version by hand.
 *
 * A version that is on npm is skipped, so running the script again after a failure
 * continues where it stopped. `--check` only asks npm and reports the plan.
 *
 * Versions come from Changesets; this script never changes them.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { readJsonFile, repoRoot } from "./register-design-system.mjs";

const REGISTRY = process.env.npm_config_registry ?? "https://registry.npmjs.org/";
const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];

/** Every publishable package of the workspace. */
export function readPackages(root = repoRoot()) {
  return readdirSync(join(root, "packages"))
    .map((name) => join(root, "packages", name))
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => ({ dir, pkg: readJsonFile(join(dir, "package.json")) }))
    .filter(({ pkg }) => pkg.private !== true)
    .map(({ dir, pkg }) => ({
      dir,
      name: pkg.name,
      version: pkg.version,
      dependsOn: DEPENDENCY_FIELDS.flatMap((field) => Object.keys(pkg[field] ?? {})),
    }));
}

/** Packages ordered so that each one follows everything it depends on. */
export function inDependencyOrder(packages) {
  const byName = new Map(packages.map((entry) => [entry.name, entry]));
  const ordered = new Set();
  const visit = (entry, path) => {
    if (ordered.has(entry)) return;
    if (path.includes(entry.name)) {
      throw new Error(`Packages depend on each other: ${[...path, entry.name].join(" -> ")}.`);
    }
    for (const name of entry.dependsOn) {
      const dependency = byName.get(name);
      if (dependency) visit(dependency, [...path, entry.name]);
    }
    ordered.add(entry);
  };
  for (const entry of packages) visit(entry, []);
  return [...ordered];
}

/** Versions of a package on npm, or `null` when npm does not know the name. */
export async function fetchVersions(name, registry = REGISTRY) {
  const url = new URL(name.replace("/", "%2f"), registry.endsWith("/") ? registry : `${registry}/`);
  const response = await fetch(url, { headers: { "cache-control": "no-cache" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`npm answered ${response.status} for ${name}.`);
  return Object.keys((await response.json()).versions ?? {});
}

function publishWithPnpm({ dir }) {
  const args = ["publish", "--access", "public", "--no-git-checks"];
  return spawnSync("pnpm", args, { cwd: dir, stdio: "inherit" }).status === 0;
}

/**
 * Publish what npm lacks.
 *
 * @returns {Promise<{ ok: boolean, published: string[], pending: string[], message: string }>}
 */
export async function publishPackages({
  packages,
  versionsOf = fetchVersions,
  publish = publishWithPnpm,
  check = false,
  log = (line) => process.stdout.write(`${line}\n`),
}) {
  const ordered = inDependencyOrder(packages);
  const known = new Map();
  for (const { name } of ordered) known.set(name, await versionsOf(name));

  const unknown = ordered.filter(({ name }) => known.get(name) === null).map(({ name }) => name);
  const pending = ordered.filter(({ name, version }) => !known.get(name)?.includes(version));
  const labels = pending.map(({ name, version }) => `${name}@${version}`);
  if (unknown.length > 0) {
    return {
      ok: false,
      published: [],
      pending: labels,
      message:
        `Nothing was published: npm does not know ${unknown.join(", ")}. A new package needs a ` +
        "first version and a trusted publisher; see the release section of docs/roadmap.md.",
    };
  }
  if (check) {
    const message = labels.length > 0 ? `To publish: ${labels.join(", ")}.` : "Nothing to publish.";
    return { ok: true, published: [], pending: labels, message };
  }

  const published = [];
  for (const [index, entry] of pending.entries()) {
    log(`Publishing ${labels[index]} (${index + 1} of ${pending.length})`);
    // The answer above can be stale, so a refusal counts only while the version is missing.
    if (!(await publish(entry)) && !(await versionsOf(entry.name))?.includes(entry.version)) {
      return {
        ok: false,
        published,
        pending: labels.slice(index),
        message:
          `${labels[index]} failed. On npm: ${published.join(", ") || "nothing new"}. Not published: ` +
          `${labels.slice(index).join(", ")}. Fix the cause and run the failed job again; it ` +
          "continues from here.",
      };
    }
    published.push(labels[index]);
  }
  const message =
    published.length > 0 ? `Published ${published.join(", ")}.` : "Nothing to publish.";
  return { ok: true, published, pending: [], message };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await publishPackages({
    packages: readPackages(),
    check: process.argv.includes("--check"),
  });
  (result.ok ? process.stdout : process.stderr).write(`${result.message}\n`);
  if (!result.ok) process.exitCode = 1;
}
