import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { contrastRatio, formatPortableColor, parseColor } from "../src/tokens/color.js";
import { checkTokenContrast } from "../src/tokens/contrast.js";
import {
  convertTokensToNative,
  parseEasing,
  parseShadow,
  toNativeTokens,
} from "../src/tokens/native.js";
import { renderNativeTokensTypeScript, tokenCssVariable } from "../src/tokens/render.js";
import {
  TOKEN_SHAPE,
  diffTokens,
  inspectTokenSource,
  parseTokenSource,
  resolveTokenSource,
  tokenFingerprint,
} from "../src/tokens/source.js";

const root = new URL("../../../", import.meta.url);
const readSource = (id) =>
  JSON.parse(readFileSync(new URL(`packages/${id}/tokens.source.json`, root), "utf8"));
const SYSTEMS = ["system-a", "system-b", "system-plr"];

test("inspectTokenSource reports every problem at once, and parse throws the first", () => {
  const source = readSource("system-plr");
  source.radius.sm = "round";
  source.radius.md = { $ref: "radius.missing" };
  source.layers.modal = -1;
  delete source.shadow.lg;
  const { issues } = inspectTokenSource(source);
  assert.deepEqual(
    issues.map((issue) => issue.path),
    ["layers.modal", "radius.sm", "shadow.lg", "radius.md"],
  );
  assert.throws(() => parseTokenSource(source), new Error(issues[0].message));
});

test("a reference to an invalid token is reported once, at its cause", () => {
  const source = readSource("system-plr");
  source.radius.sm = "round";
  source.radius.md = { $ref: "radius.sm" };
  assert.deepEqual(
    inspectTokenSource(source).issues.map((issue) => issue.path),
    ["radius.sm"],
  );
});

test("an optional color declared in one theme only is rejected", () => {
  const source = readSource("system-a");
  const accent = Object.fromEntries(
    TOKEN_SHAPE.themes.properties.light.properties.color.properties.accent.required.map((name) => [
      name,
      "#123456",
    ]),
  );
  source.themes.light.color.accent = accent;
  assert.match(inspectTokenSource(source).issues[0].message, /both themes must declare/);
  source.themes.dark.color.accent = accent;
  assert.deepEqual(inspectTokenSource(source).issues, []);
});

test("the editor schema and the engine describe the same token shape", () => {
  const schema = JSON.parse(
    readFileSync(new URL("schemas/tokens.source.schema.json", root), "utf8"),
  );
  const deref = (node) =>
    node.$ref ? { ...schema.$defs[node.$ref.replace("#/$defs/", "")] } : node;
  const compare = (shape, node, path) => {
    const resolved = deref(node);
    if (shape.leaf) {
      assert.equal(resolved.properties, undefined, `${path} must be a leaf in the schema`);
      return;
    }
    assert.deepEqual(
      Object.keys(resolved.properties).sort(),
      Object.keys(shape.properties).sort(),
      path,
    );
    assert.deepEqual([...resolved.required].sort(), [...shape.required].sort(), `${path} required`);
    for (const [key, child] of Object.entries(shape.properties)) {
      compare(child, resolved.properties[key], `${path}.${key}`);
    }
  };
  for (const [group, shape] of Object.entries(TOKEN_SHAPE)) {
    compare(shape, schema.properties[group], group);
  }
});

test("portable colors survive every supported syntax", () => {
  const cases = {
    "#abc": "#aabbcc",
    "#11223380": "rgba(17, 34, 51, 0.502)",
    "rgb(54 40 25 / 10%)": "rgba(54, 40, 25, 0.1)",
    "rgba(28, 25, 18, 0.05)": "rgba(28, 25, 18, 0.05)",
    "hsl(120 100% 25%)": "#008000",
    "hwb(0 0% 0%)": "#ff0000",
    "oklch(0.62796 0.25768 29.2339)": "#ff0000",
    "oklab(1 0 0)": "#ffffff",
    transparent: "rgba(0, 0, 0, 0)",
  };
  for (const [literal, expected] of Object.entries(cases)) {
    assert.equal(formatPortableColor(parseColor(literal)), expected, literal);
  }
  for (const literal of [
    "#12",
    "color(display-p3 1 0 0)",
    "var(--x)",
    "rebeccapurple",
    "rgb(1 2)",
  ]) {
    assert.equal(parseColor(literal), null, literal);
  }
});

test("contrast matches the WCAG reference values", () => {
  const ratio = (a, b) => contrastRatio(parseColor(a), parseColor(b));
  assert.equal(ratio("#000", "#fff"), 21);
  assert.equal(ratio("#fff", "#fff"), 1);
  assert.ok(Math.abs(ratio("#767676", "#fff") - 4.54) < 0.01);
});

test("every registered system converts to native without a loss it does not report", () => {
  for (const id of SYSTEMS) {
    const { tokens, issues } = convertTokensToNative(resolveTokenSource(readSource(id)));
    assert.deepEqual(issues, [], id);
    assert.equal(typeof tokens.spacing.scale[4], "number");
  }
});

test("native values use React Native units instead of CSS literals", () => {
  const source = readSource("system-plr");
  source.typography.family.sans = 'Onest, "Vazirmatn", ui-sans-serif, sans-serif';
  source.typography.weight.semibold = 650;
  source.typography.lineHeight.tight = "1.5rem";
  source.shadow.md = "0 2px 4px rgb(0 0 0 / 6%), inset 0 -1px 0 1px #fff";
  source.motion.duration.slow = "0.28s";
  source.motion.easing.exit = "ease-in";
  const tokens = toNativeTokens(resolveTokenSource(source));
  assert.equal(tokens.spacing.scale[4], 16);
  assert.equal(tokens.containers.full, "100%");
  assert.deepEqual(tokens.typography.family.sans, {
    names: ["Onest", "Vazirmatn"],
    generic: "system",
  });
  assert.deepEqual(tokens.typography.family.mono, { names: [], generic: "monospace" });
  assert.equal(tokens.typography.weight.semibold, 700);
  assert.deepEqual(tokens.typography.lineHeight.tight, { unit: "dp", value: 24 });
  assert.deepEqual(tokens.typography.lineHeight.normal, { unit: "ratio", value: 1.45 });
  assert.deepEqual(tokens.typography.letterSpacing.tight, { unit: "em", value: -0.025 });
  assert.deepEqual(tokens.shadow.md, [
    { offsetX: 0, offsetY: 2, blurRadius: 4, spreadDistance: 0, color: "rgba(0, 0, 0, 0.06)" },
    { offsetX: 0, offsetY: -1, blurRadius: 0, spreadDistance: 1, color: "#ffffff", inset: true },
  ]);
  assert.equal(tokens.motion.duration.slow, 280);
  assert.deepEqual(tokens.motion.easing.exit, [0.42, 0, 1, 1]);
});

test("a value without a faithful native form is reported with its path, never approximated", () => {
  const source = readSource("system-plr");
  source.containers.wide = "90vw";
  source.themes.light.color.text.primary = "color-mix(in srgb, red, blue)";
  source.motion.easing.standard = "steps(4)";
  source.typography.family.mono = "Menlo";
  const { tokens, issues } = convertTokensToNative(resolveTokenSource(source));
  assert.equal(tokens, null);
  assert.deepEqual(issues.map((issue) => issue.path).sort(), [
    "containers.wide",
    "motion.easing.standard",
    "themes.light.color.text.primary",
    "typography.family.mono",
  ]);
  assert.throws(() => toNativeTokens(resolveTokenSource(source)), /containers\.wide/);
});

test("one token change reaches both platforms and moves the fingerprint", () => {
  const before = resolveTokenSource(readSource("system-plr"));
  const changed = readSource("system-plr");
  changed.radius.md = "1rem";
  const after = resolveTokenSource(changed);
  assert.deepEqual(diffTokens(before, after), [
    { path: "radius.md", before: before.radius.md, after: "1rem" },
  ]);
  assert.equal(after.radius.md, "1rem");
  assert.equal(toNativeTokens(after).radius.md, 16);
  assert.notEqual(tokenFingerprint(before), tokenFingerprint(after));
  assert.equal(tokenFingerprint(before), tokenFingerprint(structuredClone(before)));
  assert.equal(tokenCssVariable("maivand-plr-ui", "radius.md"), "--maivand-plr-radius-md");
  assert.equal(
    tokenCssVariable("maivand-plr-ui", "themes.dark.color.action.primaryHover"),
    "--maivand-plr-color-action-primary-hover",
  );
});

test("contrast results name failing pairs per theme", () => {
  const results = checkTokenContrast(resolveTokenSource(readSource("system-b")));
  assert.ok(results.every((result) => result.passes));
  const source = readSource("system-b");
  source.themes.dark.color.action.primaryText = source.themes.dark.color.action.primary;
  const failing = checkTokenContrast(resolveTokenSource(source)).filter((item) => !item.passes);
  assert.deepEqual(failing[0], {
    theme: "dark",
    foreground: "action.primaryText",
    background: "action.primary",
    required: 4.5,
    ratio: 1,
    passes: false,
  });
});

test("the native token module is typed against the contract", () => {
  const text = renderNativeTokensTypeScript({
    tokensExport: "systemPlrNativeTokens",
    nativeTokens: toNativeTokens(resolveTokenSource(readSource("system-plr"))),
    sourcePackage: "@prism-system/ui-system-plr",
  });
  assert.match(text, /from "@prism-system\/contract\/tokens"/);
  assert.match(text, /as const satisfies NativeTokens;/);
});

test("shadow and easing literals are readable outside a whole-tree conversion", () => {
  assert.deepEqual(parseShadow("none"), []);
  assert.deepEqual(parseShadow("inset 0 1px 0 #ffffff, 0 0.5rem 1rem -2px rgb(0 0 0 / 20%)"), [
    {
      offsetX: 0,
      offsetY: 1,
      blurRadius: 0,
      spreadDistance: 0,
      color: "#ffffff",
      inset: true,
    },
    { offsetX: 0, offsetY: 8, blurRadius: 16, spreadDistance: -2, color: "rgba(0, 0, 0, 0.2)" },
  ]);
  assert.throws(() => parseShadow("0 2px"), /explicit color/);
  assert.deepEqual(parseEasing("ease-out"), [0, 0, 0.58, 1]);
  assert.throws(() => parseEasing("steps(4)"), /cubic-bezier/);
});
