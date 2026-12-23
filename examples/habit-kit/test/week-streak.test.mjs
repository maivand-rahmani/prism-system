/**
 * Renders the real web source of WeekStreak and checks what assistive
 * technology receives, and that a press reports the right day.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: ["src/index.ts"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  external: ["react", "react/jsx-runtime"],
  loader: { ".css": "empty" },
});
const compiled = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(
  require,
  compiled,
  compiled.exports,
);
const { WeekStreak } = compiled.exports;

const days = [
  { id: "mon", label: "Mon", name: "Monday", status: "done" },
  { id: "tue", label: "Tue", name: "Tuesday", status: "missed", current: true },
  { id: "wed", label: "Wed", name: "Wednesday", status: "rest" },
];
const render = (props) =>
  renderToStaticMarkup(React.createElement(WeekStreak, { label: "Reading", days, ...props }));

test("a read-only week is a named list with a full description of every day", () => {
  const html = render({ variant: "card", size: "sm", className: "mine" });
  assert.match(html, /<ul role="list" aria-label="Reading" class="week-streak mine"/);
  assert.match(html, /data-variant="card" data-size="sm"/);
  for (const text of ["Monday, done", "Tuesday, missed", "Wednesday, rest day"]) {
    assert.ok(html.includes(text), text);
  }
  assert.equal(html.match(/aria-current="date"/g)?.length, 1);
  assert.ok(!html.includes("<button"));
});

test("a selectable week has one named button per day", () => {
  const html = render({ onDaySelect() {} });
  assert.equal(html.match(/<button type="button"/g)?.length, 3);
  assert.match(html, /aria-current="date"><span class="week-streak-description">Tuesday, missed</);
});

test("status words can be translated", () => {
  const statusLabels = { done: "готово", missed: "пропуск", rest: "отдых", upcoming: "впереди" };
  assert.match(render({ statusLabels }), /Monday, готово/);
});

test("pressing a day reports that day", () => {
  const pressed = [];
  const list = WeekStreak.render({
    label: "Reading",
    days,
    onDaySelect: (day) => pressed.push(day),
  });
  for (const item of list.props.children) item.props.children.props.onClick();
  assert.deepEqual(pressed, days);
});
