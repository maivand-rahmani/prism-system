#!/usr/bin/env node
/**
 * Radix writes `dir="ltr"` on components that get no direction. Core passes the page's
 * direction instead; the switch in a real page is covered by `pnpm quality:recipes`.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { RadioGroup, RadioGroupItem, Tabs, TabsList, TabsTrigger } from "../../dist/index.js";

const h = React.createElement;

test("server markup is left-to-right when nothing names a direction", () => {
  const markup = renderToStaticMarkup(h(RadioGroup, null, h(RadioGroupItem, { value: "a" })));
  assert.match(markup, /role="radiogroup"[^>]*dir="ltr"|dir="ltr"[^>]*role="radiogroup"/);
});

test("an explicit dir wins", () => {
  const radio = renderToStaticMarkup(
    h(RadioGroup, { dir: "rtl" }, h(RadioGroupItem, { value: "a" })),
  );
  const tabs = renderToStaticMarkup(
    h(Tabs, { dir: "rtl" }, h(TabsList, null, h(TabsTrigger, { value: "a" }, "A"))),
  );
  assert.match(radio, /dir="rtl"/);
  assert.match(tabs, /dir="rtl"/);
  assert.doesNotMatch(radio + tabs, /dir="ltr"/);
});
