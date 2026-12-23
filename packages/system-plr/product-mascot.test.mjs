/** The character: every mood draws, paints only with variables, and can rest. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("./src/custom/product/mascot-art.ts", import.meta.url), "utf8");
const css = readFileSync(new URL("./src/custom/product/product.css", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const art = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);

test("every mood draws the character and honors reduced motion and rest", () => {
  for (const mood of art.MASCOT_MOODS) {
    const markup = art.moodMarkup(mood, "one");
    assert.match(markup, /class="all"/, mood);
    assert.match(markup, /prefers-reduced-motion:reduce/, mood);
    assert.ok(markup.includes(`.rm-${mood}[data-rest] *{animation:none`), mood);
    assert.doesNotMatch(markup, /undefined|NaN|\[object/, mood);
  }
});

test("two copies on one page never share clip paths", () => {
  for (const mood of art.MASCOT_MOODS) {
    const ids = (id) => [...art.moodMarkup(mood, id).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids("one").filter((id) => ids("two").includes(id)).length, 0, mood);
    const markup = art.moodMarkup(mood, "one");
    for (const [, target] of markup.matchAll(/url\(#([^)]+)\)/g)) {
      assert.ok(markup.includes(`id="${target}"`), `${mood} points at #${target}`);
    }
  }
});

test("every paint the drawing uses is defined", () => {
  const drawings = [art.MARK, ...art.MASCOT_MOODS.map((mood) => art.moodMarkup(mood, "one"))];
  const used = new Set(drawings.join("").match(/--maivand-plr-mascot-[a-z-]+/g));
  assert.ok(used.size > 10);
  for (const name of used) assert.ok(css.includes(`${name}:`), name);
});
