/**
 * The documents that the installed packages ship for their users.
 *
 * Only documents that a manifest or a component record names can be read, so a
 * document id is never a path chosen by the agent.
 */

import { readFileSync } from "node:fs";
import { posix } from "node:path";

import {
  readInstalledSystem,
  readProjectCatalog,
  resolveCompanionPackage,
  resolveConsumerPath,
} from "@prism-system/tools";

const isPath = (value) => typeof value === "string" && value !== "";

/** Every document one manifest names: its own, and those of single components. */
function manifestDocuments({ docs, components, extensions = {} }) {
  const records = [...Object.values(components), ...Object.values(extensions)];
  return [...Object.values(docs ?? {}), ...records.flatMap(({ docs, example }) => [docs, example])];
}

const kitDocuments = (kit) => Object.values(kit?.components ?? {}).map(({ docs }) => docs);

const documentId = (owner, path) => posix.join(owner, path);

/** The installed packages of the project's system: the configured one first. */
function installedPackages(cwd) {
  const { consumerRoot, packageName, installed } = readInstalledSystem({ cwd });
  const companion = resolveCompanionPackage({ consumerRoot, packageName })?.installed;
  return companion ? [installed, companion] : [installed];
}

/** `{ id, file }` of every readable document, without repeats. */
export function listDocuments(directory) {
  const sources = [
    ...installedPackages(directory).map(({ manifest, packageDir }) => ({
      owner: manifest.package,
      folder: packageDir,
      paths: manifestDocuments(manifest),
    })),
    ...readProjectCatalog({ cwd: directory }).kits.map(({ owner, directory: folder, kit }) => ({
      owner: owner ?? ".",
      folder,
      paths: kitDocuments(kit),
    })),
  ];
  return sources.flatMap(({ owner, folder, paths }) =>
    [...new Set(paths.filter(isPath))].map((path) => ({
      id: documentId(owner, path),
      file: resolveConsumerPath(folder, path),
    })),
  );
}

export function readDocument(directory, id) {
  const documents = listDocuments(directory);
  const document = documents.find((entry) => entry.id === id);
  if (document === undefined) {
    const known = documents.map((entry) => entry.id).join(", ");
    throw new Error(`Unknown document ${JSON.stringify(id)}. Installed documents: ${known}.`);
  }
  return { document: id, text: readFileSync(document.file, "utf8") };
}

/** Ids of the documents that belong to one component. */
export const componentDocuments = (owner, { docs, example }) =>
  [docs, example].filter(isPath).map((path) => documentId(owner, path));
