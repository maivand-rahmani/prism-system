#!/usr/bin/env node
/**
 * `prism-ds doctor` — read-only consumer diagnostics.
 *
 * Doctor never writes, installs, or mutates anything. It reports, in a
 * deterministic order:
 *
 *   1. the explicit consumer root and its realpath containment;
 *   2. package discovery (package.json `"designSystem"`, a legacy config, or a
 *      single dependency);
 *   3. the installed package resolved through Node package resolution;
 *   4. the public `./manifest` export, its version, and identity invariants;
 *   5. the consumer configuration state in `package.json` `"designSystem"`
 *      (a legacy `.design-system/config.json` is reported through its own label).
 *
 * Any failed check is reported with an actionable message and makes the command
 * exit non-zero. Missing configuration is expected before the first `connect`,
 * so it is reported as information, not a failure.
 */

import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { CONTRACT_VERSION, ICON_ENTRYPOINT, assertWithin } from "./constants.mjs";
import { collectEntryPrerequisites } from "./entry-scan.mjs";
import { buildIconCatalog } from "./icons.mjs";
import { detectManifestContract, manifestPlatform } from "./manifest.mjs";
import { errorCodeOf } from "./outcome.mjs";
import {
  CONSUMER_CONFIG_LABEL,
  CONSUMER_DIRECTORY,
  discoverConsumerPackage,
  readConsumerConfig,
  resolveConsumerPath,
  resolveConsumerRoot,
  resolveInstalledDesignSystem,
  verifyConsumerDesignSystem,
} from "./consumer.mjs";

/** Public subpath a design system advertises and exposes its Tailwind bridge on. */
export const TAILWIND_EXPORT_SUBPATH = "./tailwind.css";

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function info(label, detail) {
  return { label, ok: true, detail };
}

function failure(label, detail) {
  return { label, ok: false, detail };
}

/**
 * Verify the Tailwind v4 bridge advertisement and its public export, read-only:
 * the shipped manifest must advertise `./tailwind.css`, `package.json` must
 * expose the same target, and that target must be a contained regular file
 * inside the package directory.
 */
function verifyTailwindBridge({ installed, packageName }) {
  const manifestExports = isPlainObject(installed.manifest?.exports)
    ? installed.manifest.exports
    : {};
  const declaredTarget = manifestExports[TAILWIND_EXPORT_SUBPATH];
  if (declaredTarget === undefined) {
    throw new Error(
      `Shipped manifest does not advertise ${JSON.stringify(
        TAILWIND_EXPORT_SUBPATH,
      )} in its exports map.`,
    );
  }
  if (
    typeof declaredTarget !== "string" ||
    declaredTarget.trim().length === 0 ||
    !declaredTarget.startsWith("./")
  ) {
    throw new Error(
      `Shipped manifest exports[${JSON.stringify(
        TAILWIND_EXPORT_SUBPATH,
      )}] must be a "./"-relative string target (received ${JSON.stringify(
        declaredTarget ?? null,
      )}).`,
    );
  }
  const normalized = declaredTarget.trim();
  const packageExports = isPlainObject(installed.packageJson.exports)
    ? installed.packageJson.exports
    : {};
  const publicTarget = packageExports[TAILWIND_EXPORT_SUBPATH];
  if (publicTarget !== normalized) {
    throw new Error(
      `Installed "${packageName}" must expose ${JSON.stringify(
        TAILWIND_EXPORT_SUBPATH,
      )} as the manifest target ${JSON.stringify(normalized)} (received ${JSON.stringify(
        publicTarget ?? null,
      )}).`,
    );
  }
  const targetPath = assertWithin(
    installed.packageDir,
    join(installed.packageDir, normalized),
    `Tailwind bridge target for "${packageName}"`,
  );
  if (!existsSync(targetPath) || !statSync(targetPath).isFile()) {
    throw new Error(
      `Installed "${packageName}" exposes ${JSON.stringify(
        TAILWIND_EXPORT_SUBPATH,
      )} -> ${JSON.stringify(normalized)}, but that target is not a contained regular file.`,
    );
  }
  return targetPath;
}

/**
 * Verify the reserved `./icons` icon-catalog export, read-only: the shipped
 * manifest must advertise the entrypoint target, `package.json` must expose the
 * same target, and that target must be a contained regular file inside the
 * package directory. Returns the package-relative target string.
 */
export function verifyIconExport({ installed, packageName }) {
  const manifestExports = isPlainObject(installed.manifest?.exports)
    ? installed.manifest.exports
    : {};
  const declaredTarget = manifestExports[ICON_ENTRYPOINT];
  if (declaredTarget === undefined) {
    throw new Error(
      `Shipped manifest does not advertise ${JSON.stringify(ICON_ENTRYPOINT)} in its exports map.`,
    );
  }
  const packageExports = isPlainObject(installed.packageJson.exports)
    ? installed.packageJson.exports
    : {};
  const publicTarget = packageExports[ICON_ENTRYPOINT];
  if (JSON.stringify(publicTarget) !== JSON.stringify(declaredTarget)) {
    throw new Error(
      `Installed "${packageName}" must expose ${JSON.stringify(
        ICON_ENTRYPOINT,
      )} exactly as the manifest declares it ${JSON.stringify(
        declaredTarget,
      )} (received ${JSON.stringify(publicTarget ?? null)}).`,
    );
  }
  const targetPathValue = iconTargetPath(declaredTarget);
  if (targetPathValue === null) {
    throw new Error(
      `Shipped manifest exports[${JSON.stringify(
        ICON_ENTRYPOINT,
      )}] must contain a "./"-relative code target (received ${JSON.stringify(
        declaredTarget ?? null,
      )}).`,
    );
  }
  const targetPath = assertWithin(
    installed.packageDir,
    join(installed.packageDir, targetPathValue),
    `Icon catalog target for "${packageName}"`,
  );
  if (!existsSync(targetPath) || !statSync(targetPath).isFile()) {
    throw new Error(
      `Installed "${packageName}" exposes ${JSON.stringify(
        ICON_ENTRYPOINT,
      )} -> ${JSON.stringify(targetPathValue)}, but that target is not a contained regular file.`,
    );
  }
  return targetPathValue;
}

/**
 * Pick the real code target from a conditional package export. Asset/types
 * entries are not the runtime module; prefer the import target, then module,
 * default, require, and finally types.
 */
function iconTargetPath(target) {
  if (typeof target === "string") {
    return target.startsWith("./") && target.length > 2 ? target : null;
  }
  if (!isPlainObject(target)) return null;
  for (const condition of ["import", "module", "default", "require", "types"]) {
    const value = target[condition];
    if (typeof value === "string" && value.startsWith("./") && value.length > 2) {
      return value;
    }
  }
  return null;
}

/**
 * Collect a read-only diagnostic report.
 *
 * @returns {{ ok: boolean, consumerRoot: string | null, checks: { label: string, ok: boolean, detail: string, informational?: boolean }[] }}
 */
export function collectDoctorReport({ cwd, package: explicitPackage, entry } = {}) {
  const checks = [];
  let consumerRoot;
  try {
    consumerRoot = resolveConsumerRoot({ cwd });
  } catch (error) {
    checks.push(failure("consumer root", error.message));
    return { ok: false, consumerRoot: null, errorCode: errorCodeOf(error), checks };
  }
  checks.push(info("consumer root", consumerRoot));

  // Target containment: consumer-owned paths must stay inside the real root.
  // `.design-system/` is optional tool state (it may not exist), so only its
  // resolved location is checked, never its presence.
  try {
    resolveConsumerPath(consumerRoot, CONSUMER_DIRECTORY);
    resolveConsumerPath(consumerRoot, "AGENTS.md");
    resolveConsumerPath(consumerRoot, "package.json");
    checks.push(
      info(
        "target containment",
        "package.json, AGENTS.md, and the optional .design-system state directory stay " +
          "inside --cwd",
      ),
    );
  } catch (error) {
    checks.push(failure("target containment", error.message));
  }

  // Consumer config state (invalid config is a failure; absent config is not).
  let config = null;
  try {
    config = readConsumerConfig(consumerRoot);
    checks.push(
      config
        ? info(
            "consumer config",
            `${config.label} (package ${config.package}@${config.version ?? "unpinned"}, ` +
              `strict ${config.strict})`,
          )
        : info(
            "consumer config",
            `absent (${CONSUMER_CONFIG_LABEL}); run connect to configure this consumer`,
          ),
    );
  } catch (error) {
    checks.push(failure("consumer config", error.message));
  }

  // Package discovery.
  let discovered = null;
  try {
    discovered = discoverConsumerPackage({ consumerRoot, explicitPackage });
    checks.push(
      info("package discovery", `${discovered.packageName} (source: ${discovered.source})`),
    );
  } catch (error) {
    checks.push(failure("package discovery", error.message));
    return { ok: false, consumerRoot, errorCode: errorCodeOf(error), checks };
  }

  // Installed package through Node package resolution.
  let installed = null;
  try {
    installed = resolveInstalledDesignSystem({
      consumerRoot,
      packageName: discovered.packageName,
    });
    checks.push(
      info(
        "installed package",
        `${discovered.packageName}@${installed.packageJson.version} at ${installed.packageDir}`,
      ),
    );
  } catch (error) {
    checks.push(failure("installed package", error.message));
    return { ok: false, consumerRoot, errorCode: errorCodeOf(error), checks };
  }

  // Public manifest export.
  try {
    if (!existsSync(installed.manifestPath)) {
      throw new Error(`public manifest is missing at ${installed.manifestPath}`);
    }
    checks.push(
      info(
        "public manifest",
        `./manifest -> ${installed.manifestPath} (version ${installed.manifest?.version ?? "unknown"})`,
      ),
    );
  } catch (error) {
    checks.push(failure("public manifest", error.message));
  }

  // Exact version/identity invariants.
  try {
    const { version, platform } = verifyConsumerDesignSystem({
      packageName: discovered.packageName,
      expectedVersion: discovered.expectedVersion,
      installed,
    });
    checks.push(info("version/identity invariants", `exact match at ${version} (${platform})`));
  } catch (error) {
    checks.push(failure("version/identity invariants", error.message));
  }

  // Tailwind v4 bridge: the manifest advertises `./tailwind.css`, the package
  // exposes the matching public export, and its target is a contained regular
  // file. A native package has no CSS at all.
  if (
    detectManifestContract(installed.manifest) === CONTRACT_VERSION &&
    manifestPlatform(installed.manifest) === "web"
  ) {
    try {
      const bridgePath = verifyTailwindBridge({
        installed,
        packageName: discovered.packageName,
      });
      checks.push(info("tailwind bridge", `./tailwind.css -> ${bridgePath}`));
    } catch (error) {
      checks.push(failure("tailwind bridge", error.message));
    }
  }

  // Reserved icon catalog: optional. Absence means unavailable and is
  // informational; when declared, the public API and its package export target
  // must be valid and contained.
  if (detectManifestContract(installed.manifest) === CONTRACT_VERSION) {
    try {
      const catalog = buildIconCatalog({ manifest: installed.manifest });
      if (!catalog.supported) {
        checks.push(info("icon catalog", "no icon catalog declared (absence means unavailable)"));
      } else {
        const iconTarget = verifyIconExport({
          installed,
          packageName: discovered.packageName,
        });
        checks.push(
          info(
            "icon catalog",
            `${ICON_ENTRYPOINT} -> ${iconTarget} (${catalog.counts.available} icons)`,
          ),
        );
      }
    } catch (error) {
      checks.push(failure("icon catalog", error.message));
    }
  }

  // Optional explicit entry prerequisites: an installed extension, a declared
  // entrypoint, or a contained consumer source file. Read-only literal scan.
  if (typeof entry === "string" && entry.trim() !== "") {
    const result = collectEntryPrerequisites({
      consumerRoot,
      packageName: discovered.packageName,
      manifest: installed.manifest,
      installed,
      entry,
    });
    const requirements = result.report?.requirements ?? [];
    const satisfied = requirements.filter(
      (requirement) => requirement.status === "satisfied",
    ).length;
    checks.push(
      result.ok
        ? info(
            "entry prerequisites",
            `${JSON.stringify(entry.trim())}: ${satisfied}/${requirements.length} selected ` +
              "requirement(s) satisfied (literal import scan; computed expressions ignored)",
          )
        : failure("entry prerequisites", result.failures.join(" ")),
    );
  }

  const failures = checks.filter((check) => !check.ok);
  return { ok: failures.length === 0, consumerRoot, checks };
}

export function doctorHelpText() {
  return [
    "Usage: prism-ds doctor [package] --cwd <consumer-root> [--entry <path-or-extension>]",
    "",
    "Read-only diagnostics for a consumer repository: target containment, discovered",
    "package and identity, installed package version (through Node package resolution),",
    "public ./manifest availability and version, exact invariants, the Tailwind v4",
    "bridge, the optional reserved ./icons icon catalog, the package.json designSystem",
    "config state, and optional entry prerequisites for a named extension,",
    "declared entrypoint, or contained consumer source file (literal import scan;",
    "nothing is executed).",
    "",
    "Arguments:",
    "  [package]             Optional package name or system id to check explicitly.",
    "",
    "Options:",
    "  --cwd <path>          Consumer root (required; never defaults to a repo root).",
    "  --entry <path-or-extension>  Optional extension name, declared entrypoint, or",
    "                        consumer-relative source file to scan for prerequisites.",
    "  --json                Emit one JSON object with every check and the outcome.",
    "  -h, --help            Show this help.",
    "",
    "Doctor writes nothing, installs nothing, and exits non-zero when any check fails.",
    "",
  ].join("\n");
}
