import assert from "node:assert/strict";
import { test } from "node:test";
import { classPrefix, collectCssLeaks, parseBlocks, splitTopLevel } from "./css-scope.mjs";

const leaks = (css) => collectCssLeaks(css, { uiClass: "maivand-a-ui" });

test("prefix comes from the registered ui class and rejects anything else", () => {
  assert.equal(classPrefix("maivand-plr-ui"), "maivand-plr-");
  assert.throws(() => classPrefix("ui"));
  assert.throws(() => classPrefix(undefined));
});

test("top-level splitting ignores commas in functions, attributes, and strings", () => {
  assert.deepEqual(splitTopLevel(':is(a, b), [x="1,2"], c', ","), [":is(a, b)", '[x="1,2"]', "c"]);
});

test("owned selectors, own tokens, prefixed keyframes, and font faces are contained", () => {
  assert.deepEqual(
    leaks(`
      /* .button { color: red } */
      :root { --maivand-a-color: #fff; color-scheme: light; }
      :root:dir(rtl) { --maivand-a-inline: -1; }
      :root[data-prism-theme="dark"], [data-prism-density="compact"] { --maivand-a-color: #000; }
      :where(.maivand-a-ui) button, .maivand-a-card::after { content: "}"; }
      @media (pointer: coarse) { :where(.maivand-a-ui) :where(input, select) { font-size: 16px; } }
      @keyframes maivand-a-spin { to { transform: rotate(1turn); } }
      @font-face { font-family: "X"; src: url("a;b.woff2"); }
    `),
    [],
  );
});

test("a bare element, a foreign class, and another system's class all leak", () => {
  assert.equal(leaks("button { color: red }").length, 1);
  assert.equal(leaks(".card { color: red }").length, 1);
  assert.equal(leaks(".maivand-b-card { color: red }").length, 1);
  assert.equal(leaks("* { box-sizing: border-box }").length, 1);
});

test("only the unscoped half of a selector list is reported", () => {
  const found = leaks(".maivand-a-card, h1 { margin: 0 }");
  assert.equal(found.length, 1);
  assert.match(found[0], /selector h1/);
});

test("real properties or foreign tokens on the document root leak", () => {
  assert.match(leaks(":root { font-size: 14px; --maivand-a-x: 1 }")[0], /font-size: 14px/);
  assert.equal(leaks(":root { --brand: red }").length, 1);
  assert.equal(leaks("[data-prism-theme='dark'] { color: white }").length, 1);
});

test("unprefixed keyframes and Tailwind directives in shipped CSS are reported", () => {
  assert.equal(leaks("@keyframes spin { to { opacity: 0 } }").length, 1);
  assert.equal(leaks('@import "tailwindcss";').length, 1);
});

test("nested conditions keep their context and unbalanced CSS throws", () => {
  const [block] = parseBlocks("@supports (gap: 1px) { @media print { a { color: red } } }");
  assert.deepEqual(block.context, ["@supports (gap: 1px)", "@media print"]);
  assert.throws(() => parseBlocks("a { color: red"));
});

test("a neutral token alias may only point at the system's own variable", () => {
  const leaks = (value) =>
    collectCssLeaks(`:root, .maivand-a-ui { --prism-radius-sm: ${value}; }`, {
      uiClass: "maivand-a-ui",
    });
  assert.deepEqual(leaks("var(--maivand-a-radius-sm)"), []);
  assert.equal(leaks("var(--maivand-b-radius-sm)").length, 1);
  assert.equal(leaks("4px").length, 1);
});
