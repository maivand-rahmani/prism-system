/** The command line that a client's configuration holds. */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

import { ALLOWABLE_COMMANDS } from "../src/index.mjs";
import { readOptions } from "../src/run.mjs";
import { COMMANDS } from "@prism-system/tools";
import { EXECUTABLE, readJson, temporaryFolder } from "./fixture.mjs";

const run = (...args) => spawnSync(process.execPath, [EXECUTABLE, ...args], { encoding: "utf8" });

test("--help and --version answer without starting a server", () => {
  const help = run("--help");
  assert.equal(help.status, 0);
  for (const command of ALLOWABLE_COMMANDS) assert.ok(help.stdout.includes(command), command);
  const { version } = readJson(join(EXECUTABLE, "..", "..", "package.json"));
  assert.equal(run("--version").stdout.trim(), version);
});

test("a wrong option stops the server with a reason and keeps stdout clean", (t) => {
  for (const args of [
    ["--allow", "publish"],
    ["--cwd", join(temporaryFolder(t), "missing")],
    ["--write-everything"],
  ]) {
    const { status, stdout, stderr } = run(...args);
    assert.equal(status, 2, args.join(" "));
    assert.equal(stdout, "");
    assert.match(stderr, /^prism-mcp: /);
  }
});

test("the workspace comes from --cwd, then from Claude Code, then from the client", (t) => {
  const folder = temporaryFolder(t);
  const rootOf = (argv, env) => readOptions(argv, env).workspace.root;
  assert.equal(rootOf(["--cwd", folder], { CLAUDE_PROJECT_DIR: process.cwd() }), folder);
  assert.equal(rootOf([], { CLAUDE_PROJECT_DIR: folder }), folder);
  assert.equal(rootOf([], {}), process.cwd());
});

test("--allow takes repeated and comma-separated names of commands that write", () => {
  const { allow } = readOptions(["--allow", "connect,use", "--allow", "components  create"], {});
  assert.deepEqual(allow, ["connect", "use", "components create"]);
  for (const name of ALLOWABLE_COMMANDS) assert.ok(COMMANDS[name].writes.length > 0, name);
});
