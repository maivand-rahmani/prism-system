/**
 * Main TUI flows on a real disposable project and the real operations facade:
 * nothing between the keyboard and the project files is mocked.
 */

import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { render } from "ink-testing-library";
import React from "react";
import { FrameworkProvider, MouseLayout, ScreenRegistry } from "runeframe";

import { checkProjectComponents, createPrismOperations } from "../src/index.mjs";
import TuiApp, { ChangePreviewModal } from "../src/tui-app.mjs";
import { createConsumer, snapshot, writeFile } from "./consumer-fixture.mjs";
import { NATIVE, WEB, createPlatformConsumer, installRecipes } from "./platform-fixture.mjs";

const h = React.createElement;
const registry = new ScreenRegistry();
registry.register({ id: "flows", title: "Flows", component: () => null });
registry.register({
  id: "change-preview",
  title: "Change preview",
  component: (props) => h(ChangePreviewModal, props),
});

const KEYS = { enter: "\r", escape: "\u001b", right: "\u001b[C", tab: "\t" };
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function open(t, cwd, { columns = 100, rows = 60 } = {}) {
  const services = { ...createPrismOperations({ cwd }), checkCliUpdate: undefined };
  const app = render(
    h(
      MouseLayout,
      { origin: { x: 0, y: 0 }, flexDirection: "column" },
      h(FrameworkProvider, { registry, defaultScreen: "flows" }, h(TuiApp, { services })),
    ),
  );
  Object.defineProperty(app.stdout, "columns", { configurable: true, value: columns });
  Object.defineProperty(app.stdout, "rows", { configurable: true, value: rows });
  app.stdout.emit("resize");
  t.after(() => app.unmount());

  const see = async (pattern) => {
    for (let attempt = 0; attempt < 250; attempt += 1) {
      if (pattern.test(app.lastFrame() ?? "")) return app.lastFrame();
      await pause(8);
    }
    return assert.fail(`Did not see ${pattern}. Last frame:\n${app.lastFrame()}`);
  };
  const press = async (key) => {
    app.stdin.write(KEYS[key] ?? key);
    await pause(key === "escape" ? 60 : 20);
  };
  const type = async (text) => {
    for (const character of text) await press(character);
  };
  return { see, press, type };
}

test("an empty project shows the first steps and what would block an install", async (t) => {
  const options = { declared: false, installed: false };
  const ready = open(t, createConsumer(t, options));
  await ready.see(/1 {2}Browse the catalog/);
  await ready.see(/Ready to install with npm/);

  const blocked = open(t, createConsumer(t, { ...options, manager: null }));
  await blocked.see(/FIX BEFORE INSTALLING/);
  await blocked.see(/Cannot detect a package manager/);
});

test("components are found across sections and the filter is easy to leave", async (t) => {
  const { see, press, type } = open(t, createConsumer(t, { connected: true }));
  await see(/CONNECTED/);
  await press("2");
  await see(/required components/);
  await press("/");
  await type("dialog");
  await see(/\d+ matches: .*Dialog/);
  await press("enter");
  await see(/matching components · filter: dialog/);
  await see(/AlertDialog/);
  await press("escape");
  await see(/required components/);

  await press("/");
  await type("nothing-like-this");
  await see(/No matches/);
  await press("enter");
  await see(/No components match this filter/);
  await press("o");
  await see(/optional components/);
});

test("a project adds its own component after reviewing the files", async (t) => {
  const cwd = createConsumer(t, { connected: true });
  const { see, press, type } = open(t, cwd);
  await see(/CONNECTED/);
  await press("2");
  await see(/required components/);
  await press("a");
  await see(/adds no components of its own yet/);

  await press("n");
  await see(/1 of 2/);
  await type("Button");
  await press("enter");
  await see(/Button/);
  await see(/1 of 2/);
  for (let index = 0; index < "Button".length; index += 1) await press("\u007f");
  await type("StreakBadge");
  await press("enter");
  await see(/2 of 2 · what StreakBadge is for/);
  await type("Shows a streak.");
  const before = snapshot(cwd);
  await press("enter");
  await see(/Confirm new component StreakBadge/);
  await see(/prism\.components\.json · new/);
  assert.deepEqual(snapshot(cwd), before);

  await press("n");
  await see(/nothing was changed/);
  assert.deepEqual(snapshot(cwd), before);

  await press("n");
  await see(/StreakBadge/);
  await press("enter");
  await see(/Shows a streak/);
  await press("enter");
  await see(/Confirm new component StreakBadge/);
  await press("y");
  await see(/StreakBadge created/);
  const frame = await see(/Components this project adds/);
  assert.match(frame, /AVAILABLE {2}StreakBadge/);
  assert.match(frame, /import \{ StreakBadge \}/);
  assert.equal(checkProjectComponents({ cwd }).ok, true);

  await press("/");
  await type("streak");
  await see(/1 match: StreakBadge/);
  await press("enter");
  await see(/StreakBadge · added by this project/);
});

test("reviewing the files does not lose the new component, and native tokens show how code reads them", async (t) => {
  const cwd = createPlatformConsumer(t, [NATIVE]);
  const { see, press, type } = open(t, cwd);
  await see(/CONNECTED/);
  await press("3");
  await see(/React Native: colors\.text\.primary/);
  await press("2");
  await see(/required components/);
  await press("n");
  await type("StreakBadge");
  await press("enter");
  await type("Shows a streak.");
  await press("enter");
  await see(/IMPORT · NATIVE/);
  await press("v");
  await see(/DIFF 1\//);
  await press("escape");
  await see(/Confirm new component StreakBadge/);
  await press("n");
  await see(/nothing was changed/);
  await see(/required components/);
  await press("n");
  await see(/StreakBadge/);
  await press("enter");
  await see(/Shows a streak/);
  await press("enter");
  await press("v");
  await see(/DIFF 1\//);
  await press("escape");
  await see(/Confirm new component StreakBadge/);
  await press("y");
  await see(/AVAILABLE {2}StreakBadge/);
  await see(/PLATFORMS {2}React Native/);
});

test("a component that cannot be created leaves the project and the typed text alone", async (t) => {
  const cwd = createConsumer(t, { connected: true });
  const { see, press, type } = open(t, cwd);
  await see(/CONNECTED/);
  await press("2");
  await see(/required components/);
  writeFile(cwd, "prism.components.json", "{ broken");
  const before = snapshot(cwd);
  await press("n");
  await type("StreakBadge");
  await press("enter");
  await type("Shows a streak.");
  await press("enter");
  await see(/not valid JSON/);
  await see(/2 of 2/);
  assert.deepEqual(snapshot(cwd), before);
});

test("recipes of the project and its packages are listed, filtered, and explained", async (t) => {
  const cwd = createPlatformConsumer(t, [WEB]);
  const { see, press, type } = open(t, cwd);
  await see(/CONNECTED/);
  await press("6");
  await see(/This project has no recipes yet/);

  installRecipes(cwd);
  await press("l");
  await see(/\d+ ready · 0 not ready/);
  await see(/READY {2}habit-week · this project/);
  await see(/SOURCE · WEB {2}recipes\/habit-week\/web\/habit-week\.tsx/);
  await press("j");
  await see(/› READY {2}sidebar-shell/);
  await see(/SOURCE · WEB {2}node_modules\/@prism-system\/recipes/);

  await press("/");
  await type("WeekStreak");
  await see(/1 match: habit-week/);
  await press("enter");
  await see(/1 match filter: WeekStreak/);
  await press("escape");
  writeFile(cwd, "prism.components.json", "{}");
  await press("l");
  await see(/Fix first: /);
  await see(/NOT READY {2}habit-week/);
  await press("k");
  await see(/additional components habit-kit#WeekStreak/);
});

test("pasted text and fast typing reach the input", async (t) => {
  const { see, press } = open(t, createConsumer(t, { connected: true }));
  await see(/CONNECTED/);
  await press("2");
  await press("/");
  await press("dialog");
  await see(/\d+ matches: .*Dialog/);
  await press("escape");
  await press("4");
  await press("t");
  await press("\u001b[200~src/app.css\n\u001b[201~");
  await see(/src\/app\.css/);
});

test("a token filter searches every group; choosing a group leaves the filter", async (t) => {
  const { see, press, type } = open(t, createConsumer(t, { connected: true }));
  await see(/CONNECTED/);
  await press("3");
  await see(/token names/);
  await press("/");
  await type("primary");
  await press("enter");
  await see(/all groups · \d+\/\d+ token names · filter: primary/);
  await press("]");
  const frame = await see(/token names/);
  assert.doesNotMatch(frame, /filter: primary/);
});

test("? explains the keys of the current screen and returns to it", async (t) => {
  const { see, press } = open(t, createConsumer(t, { connected: true }));
  await see(/CONNECTED/);
  await press("4");
  await see(/Read-only project checks/);
  await press("?");
  const help = await see(/Keys · Checks/);
  assert.match(help, /ON THIS SCREEN/);
  assert.match(help, /Run doctor/);
  assert.match(help, /EVERYWHERE/);
  await press("?");
  await see(/Read-only project checks/);
});

test("arrows switch tabs and Manage opens from any of them", async (t) => {
  const { see, press } = open(t, createConsumer(t, { connected: true }));
  await see(/Connected design system/);
  await press("right");
  await see(/Manifest component catalog/);
  await press("m");
  await see(/System lifecycle/);
  await press("escape");
  await see(/Manifest component catalog/);
});

test("a failed check leads to its repairs and back, and checks never write", async (t) => {
  const root = createConsumer(t, { connected: true });
  rmSync(join(root, "node_modules/@prism-system/ui-system-a/dist/index.css"));
  const before = snapshot(root);
  const { see, press } = open(t, root);
  await see(/CONNECTED/);
  await press("4");
  await see(/Read-only project checks/);
  assert.doesNotMatch(await see(/Run check/), /Find a repair/);
  await press("c");
  await see(/check reported failures/);
  await see(/Find a repair/);
  await press("f");
  await see(/Project recovery/);
  await see(/Reinstall the package/);
  await see(/prism-ds install @prism-system\/ui-system-a/);
  await press("escape");
  await see(/Read-only project checks/);
  assert.deepEqual(snapshot(root), before);
});

test("an unreadable configuration can be diagnosed from the error screen", async (t) => {
  const root = createConsumer(t, { connected: true });
  writeFile(root, "package.json", '{ "name": "consumer-app", "designSystem": 7 }\n');
  const { see, press } = open(t, root);
  await see(/Project state could not be read/i);
  await press("f");
  await see(/Project recovery/);
  await press("escape");
  await see(/Project state could not be read/i);
});

test("connect shows the exact file diff before anything is written", async (t) => {
  const root = createConsumer(t);
  const before = snapshot(root);
  const { see, press } = open(t, root);
  await see(/Configure this system/);
  await press("c");
  await see(/CHANGE PREVIEW/);
  await press("v");
  const diff = await see(/CHANGES · \+\d+ -\d+|NEW FILE · \+\d+/);
  assert.match(diff, /\+ .*"designSystem"/);
  await press("f");
  await see(/BEFORE · PRESENT/);
  await press("escape");
  await see(/CHANGE PREVIEW/);
  assert.deepEqual(snapshot(root), before);
  await press("y");
  await see(/Connect complete/);
  await see(/Connected design system/);
});
