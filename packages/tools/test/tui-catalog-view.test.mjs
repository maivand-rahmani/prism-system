/** React-free TUI logic: what tabs list, what a filter previews, help, diffs, setup. */

import assert from "node:assert/strict";
import { test } from "node:test";

import { createPrismOperations } from "../src/index.mjs";
import {
  componentEntries,
  filterPreviewText,
  iconEntries,
  tokenEntries,
} from "../src/tui/utils/catalog-view.mjs";
import { fileDiffRows } from "../src/tui/utils/format.mjs";
import { helpSections } from "../src/tui/utils/help-content.mjs";
import { createConsumer } from "./consumer-fixture.mjs";

const componentCatalog = {
  components: [
    { name: "Button", required: true, optional: false, variants: ["destructive"] },
    { name: "Dialog", required: true, optional: false, members: ["Title"] },
    { name: "AlertDialog", required: false, optional: true },
  ],
};
const tokenCatalog = {
  groups: [
    { group: "color", tokens: [{ name: "color.text", path: "text" }] },
    { group: "spacing", tokens: [{ name: "spacing.4", path: "scale.4" }] },
  ],
};
const iconCatalog = {
  icons: [
    { name: "Search", exportName: "SearchIcon", category: "actions", available: true },
    { name: "Home", exportName: "HomeIcon", category: "navigation", available: false },
  ],
};

const names = (entries) => entries.map((entry) => entry.name);

test("a component filter searches every section; without one the section is shown whole", () => {
  assert.deepEqual(names(componentEntries(componentCatalog, { section: "optional" })), [
    "AlertDialog",
  ]);
  assert.deepEqual(names(componentEntries(componentCatalog, { query: "dialog" })), [
    "Dialog",
    "AlertDialog",
  ]);
  assert.deepEqual(names(componentEntries(componentCatalog, { query: "destructive" })), ["Button"]);
  assert.deepEqual(componentEntries(componentCatalog, { section: "categories" }), []);
  assert.deepEqual(componentEntries(null, { query: "x" }), []);
});

test("a token filter searches every group and names the group of each match", () => {
  assert.deepEqual(tokenEntries(tokenCatalog, { group: "spacing" }), {
    label: "spacing",
    total: 1,
    tokens: [{ name: "spacing.4", path: "scale.4" }],
  });
  const found = tokenEntries(tokenCatalog, { group: "spacing", query: "text" });
  assert.equal(found.label, "all groups");
  assert.equal(found.total, 2);
  assert.deepEqual(found.tokens, [{ name: "color.text", path: "text", group: "color" }]);
  assert.deepEqual(tokenEntries({ groups: [] }).tokens, []);
});

test("unpublished icons never match", () => {
  assert.deepEqual(names(iconEntries(iconCatalog, { query: "icon" })), ["Search"]);
});

test("the filter preview counts exactly what the tab will list", () => {
  const catalogs = { componentCatalog, tokenCatalog, iconCatalog };
  assert.equal(
    filterPreviewText("component-search", "dialog", catalogs),
    "2 matches: Dialog, AlertDialog",
  );
  assert.equal(filterPreviewText("token-search", "spacing", catalogs), "1 match: spacing.4");
  assert.match(filterPreviewText("icon-search", "home", catalogs), /^No matches/);
  assert.match(filterPreviewText("icon-search", "  ", catalogs), /shows everything/);
  const many = {
    components: Array.from({ length: 9 }, (_, index) => ({ name: `Card${index}`, required: true })),
  };
  assert.match(
    filterPreviewText("component-search", "card", { ...catalogs, componentCatalog: many }),
    /Card5, and 3 more$/,
  );
});

test("help lists the actions of the screen and explains the disabled ones", () => {
  const [screen, everywhere] = helpSections({
    tabs: true,
    actions: [
      { key: "run", shortcut: "c", label: "Run check" },
      { key: "wait", shortcut: "g", label: "Update", disabled: true, disabledReason: "Choose npm" },
      { key: "open-manage", shortcut: "m", label: "Manage" },
    ],
  });
  assert.deepEqual(screen.rows, [
    { keys: "c", label: "Run check", note: null },
    { keys: "g", label: "Update", note: "Choose npm" },
  ]);
  assert.ok(everywhere.rows.some((row) => row.keys === "?"));
  assert.ok(everywhere.rows.some((row) => row.keys === "m"));
  assert.equal(helpSections().length, 1);
});

test("a file preview shows signed changed lines and wraps them with the sign", () => {
  const rows = fileDiffRows(
    { path: "a.css", before: "a\nold\n", after: `a\n${"n".repeat(12)}\n` },
    10,
  );
  assert.deepEqual(rows[0], { kind: "section", text: "CHANGES · +1 -1" });
  assert.ok(rows.some((row) => row.kind === "removed" && row.text === "- old"));
  assert.deepEqual(
    rows.filter((row) => row.kind === "added").map((row) => row.text),
    ["+ nnnnnnnn", "+ nnnn"],
  );
  assert.match(fileDiffRows({ path: "a", before: null, after: "x\n" }, 20)[0].text, /^NEW FILE/);
  assert.match(
    fileDiffRows({ path: "a", before: "x\n", after: null }, 20)[0].text,
    /^REMOVED FILE/,
  );
  assert.equal(fileDiffRows({ path: "a", before: "x", after: "x" }, 20)[0].kind, "note");
});

test("an empty project says up front what would block an install", (t) => {
  const options = { declared: false, installed: false };
  const ready = createPrismOperations({ cwd: createConsumer(t, options) }).getProjectState();
  assert.equal(ready.status, "empty");
  assert.equal(ready.setup.ready, true);
  assert.equal(ready.setup.manager, "npm");

  const bare = createPrismOperations({
    cwd: createConsumer(t, { ...options, manager: null }),
  }).getProjectState();
  assert.equal(bare.setup.ready, false);
  assert.match(bare.setup.blocker, /package manager/);
});
