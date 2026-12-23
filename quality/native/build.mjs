#!/usr/bin/env node
/**
 * Build the native gallery as a product would: a separate project that installs
 * the packed Prism packages from their tarballs, then a release build of the
 * real application with its JavaScript inside.
 *
 *   node quality/native/build.mjs <ios|android>
 *   node quality/native/build.mjs prepare      # only the installed project
 *
 * Prints the path of the application as the last line and, in GitHub Actions,
 * sets it as the `app` output. Needs Xcode or the Android SDK.
 */
import { appendFileSync, cpSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { assertSucceeded, npmInstall, write } from "../lib/consumer.mjs";
import { ROOT, createRunDirectory, packWorkspace, readJson } from "../lib/packed.mjs";

const GALLERY = join(ROOT, "apps", "native-gallery");
const KIT = "@prism-examples/habit-kit";

const [platform] = process.argv.slice(2);
if (!["ios", "android", "prepare"].includes(platform)) {
  throw new Error("Usage: node quality/native/build.mjs <ios|android|prepare>");
}

/** Long native builds print as they go, so a stuck step is visible. */
function run(command, args, cwd) {
  process.stdout.write(`\n> ${command} ${args.join(" ")}\n`);
  const { status, error } = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (status !== 0) throw error ?? new Error(`${command} exited with ${status}`);
}

/** The gallery with every workspace dependency replaced by a packed file. */
function createProject(runDirectory) {
  const packages = packWorkspace(runDirectory);
  const project = join(runDirectory, "gallery");
  const skipped = new Set(["node_modules", ".expo", ".turbo", "dist", "ios", "android"]);
  cpSync(GALLERY, project, {
    recursive: true,
    filter: (source) => !skipped.has(source.slice(GALLERY.length + 1).split(/[\\/]/)[0]),
  });
  // The project component is source that a product owns, so it is copied, not packed.
  const kit = join(runDirectory, "habit-kit");
  cpSync(join(ROOT, "examples", "habit-kit"), kit, {
    recursive: true,
    filter: (source) => !source.includes("node_modules"),
  });
  const kitPackage = readJson(join(kit, "package.json"));
  delete kitPackage.devDependencies;
  kitPackage.dependencies = {};
  kitPackage.peerDependencies = {};
  write(join(kit, "package.json"), kitPackage);

  const pkg = readJson(join(project, "package.json"));
  const tarballs = {};
  for (const [name, range] of Object.entries(pkg.dependencies)) {
    if (!String(range).startsWith("workspace:")) continue;
    if (name === KIT) pkg.dependencies[name] = "file:../habit-kit";
    else tarballs[name] = pkg.dependencies[name] = `file:${packages.get(name).tarball}`;
  }
  // The packages also depend on each other; those edges must use the same files.
  pkg.overrides = tarballs;
  write(join(project, "package.json"), pkg);
  // A linked folder would resolve its imports outside the project.
  write(join(project, ".npmrc"), "install-links=true\n");
  return project;
}

const BUILDS = {
  android(project) {
    run(
      "./gradlew",
      [":app:assembleRelease", "-PreactNativeArchitectures=x86_64"],
      join(project, "android"),
    );
    return join(project, "android/app/build/outputs/apk/release/app-release.apk");
  },
  ios(project) {
    const ios = join(project, "ios");
    run("pod", ["install"], ios);
    const workspace = readdirSync(ios).find((name) => name.endsWith(".xcworkspace"));
    const scheme = workspace.replace(".xcworkspace", "");
    run(
      "xcodebuild",
      [
        ...["-workspace", workspace, "-scheme", scheme],
        ...["-configuration", "Release", "-sdk", "iphonesimulator"],
        ...["-destination", "generic/platform=iOS Simulator", "-derivedDataPath", "build"],
        ...[
          `ARCHS=${process.arch === "arm64" ? "arm64" : "x86_64"}`,
          "CODE_SIGNING_ALLOWED=NO",
          "-quiet",
        ],
      ],
      ios,
    );
    return join(ios, "build/Build/Products/Release-iphonesimulator", `${scheme}.app`);
  },
};

const project = createProject(createRunDirectory(`native-${platform}`));
Object.assign(process.env, { CI: "1", EXPO_NO_TELEMETRY: "1" });
assertSucceeded(npmInstall(project));
if (platform === "prepare") {
  process.stdout.write(`${project}\n`);
} else {
  run("npx", ["--no-install", "expo", "prebuild", "--platform", platform, "--no-install"], project);
  const app = BUILDS[platform](project);
  if (!existsSync(app)) throw new Error(`The build did not write ${app}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `app=${app}\n`);
  process.stdout.write(`${app}\n`);
}
