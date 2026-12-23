/** Changes: previewed first, confirmed by a person, refused when anything differs. */

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { confirm, connect, createProject, readJson, temporaryFolder, write } from "./fixture.mjs";

const HABIT_RING = {
  command: "components create",
  name: "HabitRing",
  summary: "Shows the progress of one habit.",
};
const packageJson = (root) => readFileSync(join(root, "package.json"), "utf8");
const isConnected = (root) => readJson(join(root, "package.json")).designSystem !== undefined;

test("a preview shows the exact diff and writes nothing", async (t) => {
  const root = createProject(t);
  const before = packageJson(root);
  const { client, call } = await connect(t, root, { onQuestion: confirm });
  const { data, blocks } = await call("preview_change", { command: "connect" });
  assert.deepEqual(
    data.files.map(({ path }) => path),
    ["package.json", "AGENTS.md"],
  );
  assert.match(blocks[0], /^\+ {2}"designSystem": \{$/m);
  assert.equal(packageJson(root), before);
  assert.equal(existsSync(join(root, "AGENTS.md")), false);

  // Read-only means that there is no plan to apply, and no tool to apply it with.
  assert.equal(data.plan, undefined);
  assert.equal(data.terminalCommand, `prism-ds connect --cwd ${root}`);
  await assert.rejects(client.callTool({ name: "apply_change", arguments: { plan: "x" } }));
});

for (const era of ["legacy", "auto"]) {
  test(`a confirmed plan is applied once (${era})`, async (t) => {
    const root = createProject(t);
    const questions = [];
    const { call } = await connect(t, root, {
      era,
      allow: ["connect"],
      onQuestion: (question) => questions.push(question.message) && confirm(),
    });
    const { data } = await call("preview_change", { command: "connect" });
    const applied = await call("apply_change", { plan: data.plan });
    assert.equal(applied.data.applied, true);
    assert.equal(isConnected(root), true);
    assert.equal(questions.length, 1);
    assert.match(questions[0], /connect[\s\S]*package\.json \(\+\d+ -\d+\)[\s\S]*AGENTS\.md/);

    const again = await call("apply_change", { plan: data.plan });
    assert.equal(again.isError, true);
    assert.equal(questions.length, 1);
  });
}

test("anything but a clear yes changes nothing", async (t) => {
  const root = createProject(t);
  const answers = [
    { action: "decline" },
    { action: "cancel" },
    { action: "accept", content: { confirm: false } },
  ];
  const { call } = await connect(t, root, {
    allow: ["connect"],
    onQuestion: () => answers.shift(),
  });
  while (answers.length > 0) {
    const { data } = await call("preview_change", { command: "connect" });
    const answer = await call("apply_change", { plan: data.plan });
    assert.equal(answer.data.applied, false);
  }
  assert.equal(isConnected(root), false);
});

test("a client that cannot ask a person cannot change anything", async (t) => {
  const root = createProject(t);
  const { call } = await connect(t, root, { allow: ["connect"] });
  const { data } = await call("preview_change", { command: "connect" });
  const answer = await call("apply_change", { plan: data.plan });
  assert.equal(answer.isError, true);
  assert.match(answer.message, /cannot ask the user[\s\S]*prism-ds connect --cwd/);
  assert.equal(isConnected(root), false);
});

test("only the commands named with --allow get a plan", async (t) => {
  const { call } = await connect(t, createProject(t), { allow: ["connect"], onQuestion: confirm });
  const { data } = await call("preview_change", HABIT_RING);
  assert.equal(data.plan, undefined);
  assert.match(data.next, /--allow "components create"/);
});

test("a project that changed after the preview is left alone", async (t) => {
  const root = createProject(t);
  const edited = { ...readJson(join(root, "package.json")), description: "Edited meanwhile" };
  const { call } = await connect(t, root, {
    allow: ["connect"],
    // The user edits the file while the question is on the screen, then agrees.
    onQuestion: () => {
      write(root, "package.json", edited);
      return confirm();
    },
  });
  const { data } = await call("preview_change", { command: "connect" });
  const answer = await call("apply_change", { plan: data.plan });
  assert.equal(answer.isError, true);
  assert.match(answer.data.failures[0], /changed after it was previewed/);
  assert.deepEqual(readJson(join(root, "package.json")), edited);
  assert.equal(existsSync(join(root, "AGENTS.md")), false);
});

test("two plans confirmed at the same moment cannot overwrite each other", async (t) => {
  const root = createProject(t);
  const { call } = await connect(t, root, { allow: ["connect"], onQuestion: confirm });
  const previews = await Promise.all([
    call("preview_change", { command: "connect" }),
    call("preview_change", { command: "connect", strict: false }),
  ]);
  const answers = await Promise.all(
    previews.map(({ data }) => call("apply_change", { plan: data.plan })),
  );
  assert.deepEqual(answers.map(({ isError }) => isError).sort(), [false, true]);
});

test("a new component of the project is created, checked, and refused twice", async (t) => {
  const root = createProject(t);
  const { call } = await connect(t, root, {
    allow: ["components create"],
    onQuestion: confirm,
  });
  const { data } = await call("preview_change", HABIT_RING);
  const applied = await call("apply_change", { plan: data.plan });
  assert.equal(applied.data.applied, true);
  for (const { path } of data.files) assert.ok(existsSync(join(root, path)), path);

  const created = await call("get_component", { name: "HabitRing" });
  assert.equal(created.data.component.from, "this project");
  const repeated = await call("preview_change", HABIT_RING);
  assert.equal(repeated.isError, true);
  assert.match(repeated.data.failures[0], /already exists/);
});

test("no argument leads a change out of the project", async (t) => {
  const workspace = temporaryFolder(t);
  const root = createProject(t);
  symlinkSync(workspace, join(root, "shared"), "junction");
  mkdirSync(join(root, "src"));
  const { call } = await connect(t, root, {
    allow: ["components create", "use"],
    onQuestion: confirm,
  });
  for (const directory of ["../elsewhere", "shared", workspace]) {
    const answer = await call("preview_change", { ...HABIT_RING, directory });
    assert.equal(answer.isError, true, directory);
    assert.equal(answer.data?.plan, undefined);
  }
});

test("a misplaced or missing argument is explained", async (t) => {
  const { call } = await connect(t, createProject(t));
  const misplaced = await call("preview_change", { command: "connect", name: "HabitRing" });
  assert.match(misplaced.message, /"connect" does not take name/);
  const missing = await call("preview_change", { command: "switch", package: "system-a" });
  assert.equal(missing.isError, true);
  assert.match(missing.data.failures[0], /explicit exact version/);
  const unknown = await call("preview_change", { command: "publish" });
  assert.equal(unknown.isError, true);
});
