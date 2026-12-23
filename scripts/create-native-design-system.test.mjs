/** `ds:create --platforms`: one system, two packages, one token source. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { repoRoot } from "./register-design-system.mjs";
import { findDrift } from "./sync-native-template.mjs";
import { validateDesignSystem } from "./validate-design-system.mjs";

const root = repoRoot();
const reference = join(root, "packages", "system-plr-native");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

function tempRoot(t) {
  const directory = mkdtempSync(join(tmpdir(), "prism-create-native-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

/** `register` also writes `config/`, which no test needs unless it validates the result. */
function create(output, args, { register = false } = {}) {
  return spawnSync(
    process.execPath,
    [
      join(root, "scripts", "create-design-system.mjs"),
      ...args,
      "--output",
      output,
      ...(register ? [] : ["--no-register"]),
    ],
    { cwd: root, encoding: "utf8" },
  );
}

const listFiles = (directory) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

test("both packages come from one token source, under one name", (t) => {
  const output = tempRoot(t);
  const tokens = readJson(join(root, "packages/system-a/tokens.source.json"));
  tokens.themes.light.color.action.primary = "#123456";
  const file = join(output, "tokens.json");
  writeFileSync(file, JSON.stringify(tokens));
  const result = create(output, [
    "two-sides",
    "--platforms",
    "web,native",
    "--name",
    "Two Sides",
    "--tokens",
    file,
  ]);
  assert.equal(result.status, 0, result.stderr);

  const web = join(output, "packages/two-sides");
  const native = join(output, "packages/two-sides-native");
  assert.match(readFileSync(join(web, "src/styles/tokens.css"), "utf8"), /#123456/);
  const nativeTokens = readFileSync(join(native, "src/tokens/index.ts"), "utf8");
  assert.match(nativeTokens, /export const twoSidesNativeTokens/);
  assert.match(nativeTokens, /#123456/);
  assert.equal(existsSync(join(native, "tokens.source.json")), false);

  const pkg = readJson(join(native, "package.json"));
  assert.equal(pkg.name, "@prism-system/ui-two-sides-native");
  assert.equal(pkg.prismSystem.name, readJson(join(web, "package.json")).prismSystem.name);
  assert.deepEqual(readdirSync(join(output, "packages")).sort(), ["two-sides", "two-sides-native"]);
});

test("a new native package has every component of the reference one and none of its brand", (t) => {
  const output = tempRoot(t);
  const result = create(output, ["pulse", "--platforms", "web,native"]);
  assert.equal(result.status, 0, result.stderr);
  const native = join(output, "packages/pulse-native");
  assert.deepEqual(
    Object.keys(readJson(join(native, "design-system.json")).components).sort(),
    Object.keys(readJson(join(reference, "design-system.json")).components).sort(),
  );
  for (const path of listFiles(native)) {
    const content = readFileSync(path, "utf8");
    assert.doesNotMatch(content, /system-plr|systemPlr|Plan Like/i, path);
    assert.doesNotMatch(content, /\{\{[A-Z]/, path);
    assert.doesNotMatch(content, /\b(?:TODO|FIXME|not implemented)\b/i, path);
  }
});

test("what the command writes needs no formatting afterwards", (t) => {
  const output = tempRoot(t);
  cpSync(join(root, ".prettierrc.json"), join(output, ".prettierrc.json"));
  cpSync(join(root, ".prettierignore"), join(output, ".prettierignore"));
  const brief = join(output, "brief.json");
  writeFileSync(brief, JSON.stringify({ project: "Pulse", direction: ["calm"], avoid: [] }));
  // Short and long names move different line breaks.
  for (const id of ["a", "a-rather-long-system-name"]) {
    const result = create(output, [id, "--platforms", "web,native", "--brief", brief]);
    assert.equal(result.status, 0, result.stderr);
  }
  const check = spawnSync(
    process.execPath,
    [join(root, "node_modules/prettier/bin/prettier.cjs"), "--check", "packages"],
    { cwd: output, encoding: "utf8" },
  );
  assert.equal(check.status, 0, check.stderr);
});

test("the template keeps the toolchain and the behavior of the reference package", () => {
  assert.deepEqual(
    findDrift().map(({ file }) => file),
    [],
    "run node scripts/sync-native-template.mjs --write",
  );
  const template = readJson(join(root, "templates/design-system-native/package.json.template"));
  const pkg = readJson(join(reference, "package.json"));
  for (const field of [
    "exports",
    "files",
    "scripts",
    "dependencies",
    "peerDependencies",
    "peerDependenciesMeta",
    "devDependencies",
  ]) {
    assert.deepEqual(template[field], pkg[field], field);
  }
});

test("a generated native package passes its own type check and behavior tests", (t) => {
  if (!existsSync(join(root, "packages/native-core/dist/index.d.ts"))) {
    t.skip("packages/native-core/dist is not built; run pnpm build first");
    return;
  }
  const output = tempRoot(t);
  const result = create(output, ["pulse", "--platforms", "web,native"]);
  assert.equal(result.status, 0, result.stderr);
  const native = join(output, "packages/pulse-native");
  cpSync(join(root, "tsconfig.base.json"), join(output, "tsconfig.base.json"));
  symlinkSync(join(reference, "node_modules"), join(native, "node_modules"), "dir");
  // pnpm's launcher, because it also tells Jest where the transforms are.
  const run = (command, ...args) => {
    const { status, stdout, stderr, error } = spawnSync(command, args, {
      cwd: native,
      encoding: "utf8",
    });
    assert.equal(status, 0, `${command} ${args.join(" ")}\n${error ?? ""}${stdout}${stderr}`);
  };
  const tsc = join(root, "node_modules/typescript/bin/tsc");
  run(process.execPath, tsc, "-p", "tsconfig.json", "--noEmit");
  run(process.execPath, tsc, "-p", "tsconfig.test.json", "--noEmit");
  run(join(reference, "node_modules/.bin/jest"), "--ci");
});

test("native joins a web-only system and leaves the web package as it was", (t) => {
  const output = tempRoot(t);
  // The generated files are formatted with the settings of the root they are in.
  cpSync(join(root, ".prettierrc.json"), join(output, ".prettierrc.json"));
  for (const id of ["system-a", "system-b"]) {
    const web = join(output, "packages", id);
    mkdirSync(web, { recursive: true });
    cpSync(join(root, "packages", id), web, {
      recursive: true,
      filter: (path) => !/[\\/](?:node_modules|dist|\.turbo)$/.test(path),
    });
    const before = listFiles(web).map((path) => [path, readFileSync(path, "utf8")]);
    const result = create(output, [id, "--platforms", "native"]);
    assert.equal(result.status, 0, result.stderr);
    for (const [path, content] of before) assert.equal(readFileSync(path, "utf8"), content, path);

    const pkg = readJson(join(web, "package.json"));
    const nativePkg = readJson(join(`${web}-native`, "package.json"));
    assert.equal(nativePkg.prismSystem.name, pkg.prismSystem.name);
    const again = create(output, [id, "--platforms", "native"]);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /already exists/);
  }
});

test("the default stays a web package alone", (t) => {
  const output = tempRoot(t);
  const result = create(output, ["web-only"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(join(output, "packages")), ["web-only"]);
});

test("a wrong request is refused and leaves nothing behind", (t) => {
  const output = tempRoot(t);
  const cases = [
    [["pulse", "--platforms", "native"], /does not exist\. Use "--platforms web,native"/],
    [["pulse", "--platforms", "web,ios"], /Unknown platform "ios"/],
    [["pulse", "--platforms", ""], /Unknown platform/],
    [["pulse-native"], /pnpm ds:create pulse --platforms web,native/],
    [["pulse", "--platforms", "native", "--name", "Pulse"], /--name cannot be used/],
  ];
  for (const [args, message] of cases) {
    const result = create(output, args);
    assert.equal(result.status, 1, args.join(" "));
    assert.match(result.stderr, message);
  }
  assert.equal(existsSync(join(output, "packages")), false);
});

test("one platform that exists already stops the other one too", (t) => {
  const output = tempRoot(t);
  mkdirSync(join(output, "packages/pulse-native"), { recursive: true });
  const result = create(output, ["pulse", "--platforms", "web,native"]);
  assert.equal(result.status, 1);
  assert.deepEqual(readdirSync(join(output, "packages")), ["pulse-native"]);
});

test("ds:check reads both packages and names a native one that drifted", (t) => {
  const output = tempRoot(t);
  const result = create(output, ["pulse", "--platforms", "web,native"], { register: true });
  assert.equal(result.status, 0, result.stderr);
  // This root has no applications, so only their checks may fail.
  const nativeCheck = () => {
    const { checks, failures } = validateDesignSystem({
      id: "pulse",
      root: output,
      runCommands: false,
    });
    const { ok } = checks.find(({ name }) => name === "native package");
    return { ok, failures: failures.filter((failure) => !/apps?[/\\ ]/i.test(failure)) };
  };
  assert.deepEqual(nativeCheck(), { ok: true, failures: [] });

  const native = join(output, "packages/pulse-native");
  const button = join(native, "src/components/button.tsx");
  const source = readFileSync(button, "utf8");
  writeFileSync(button, `import "@prism-system/ui-pulse/styles.css";\n${source}`);
  const tokens = join(native, "src/tokens/index.ts");
  writeFileSync(tokens, `${readFileSync(tokens, "utf8")}\n`);
  const { ok, failures } = nativeCheck();
  assert.equal(ok, false);
  const text = failures.join("\n");
  assert.match(text, /imports web code/);
  assert.match(text, /src\/tokens\/index\.ts/);
});
