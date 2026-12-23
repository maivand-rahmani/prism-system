/**
 * A component must not turn a right-to-left page around. Radix writes
 * `dir="ltr"` on its roots by default; core leaves the attribute out unless a
 * product sets it. Runs against the build; the browser suite covers arrow keys
 * and popups.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import * as core from "../../dist/index.js";

const h = React.createElement;

/** Every root that Radix gives a direction, rendered closed. */
const roots = {
  Tabs: (props) =>
    h(
      core.Tabs,
      { defaultValue: "a", ...props },
      h(core.TabsList, null, h(core.TabsTrigger, { value: "a" }, "A")),
    ),
  RadioGroup: (props) => h(core.RadioGroup, props, h(core.RadioGroupItem, { value: "a" })),
  Select: (props) => h(core.Select, props, h(core.SelectTrigger, { "aria-label": "Pick" })),
  ToggleGroup: (props) =>
    h(
      core.ToggleGroupRoot,
      { type: "single", ...props },
      h(core.ToggleGroupPrimitive.Item, { value: "a" }, "A"),
    ),
  Toolbar: (props) =>
    h(
      core.ToolbarRoot,
      props,
      h(
        core.ToolbarToggleGroupRoot,
        { type: "multiple" },
        h(core.ToolbarPrimitive.ToggleItem, { value: "a" }, "A"),
      ),
    ),
};

for (const [name, render] of Object.entries(roots)) {
  test(`${name} writes a direction only when it is given one`, () => {
    assert.doesNotMatch(renderToStaticMarkup(render({})), /\sdir=/);
    const explicit = renderToStaticMarkup(render({ dir: "rtl" }));
    assert.equal(explicit.match(/\sdir="rtl"/g)?.length, 1);
    assert.doesNotMatch(explicit, /dir="ltr"/);
  });
}

test("asChild keeps the product's element, its own dir, and every root prop", () => {
  const markup = renderToStaticMarkup(
    h(
      core.RadioGroup,
      { asChild: true, className: "root", "aria-label": "Size" },
      h("section", { className: "mine", dir: "rtl" }, h(core.RadioGroupItem, { value: "a" })),
    ),
  );
  assert.match(markup, /^<section [^>]*role="radiogroup"/);
  assert.match(markup, /class="root mine"/);
  assert.match(markup, /aria-label="Size"/);
  assert.match(markup, /dir="rtl"/);
});
