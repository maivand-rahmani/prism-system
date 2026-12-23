import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const styles = readFileSync(new URL("./src/components/button/button.css", import.meta.url), "utf8");
const sizeRules = new Map();
for (const [, size, declarations] of styles.matchAll(
  /:where\(\.maivand-plr-ui\)\.maivand-plr-button-(sm|md|lg|icon)\s*\{([^}]*)\}/g,
)) {
  // The base rule comes first; later matches are touch-screen overrides in media queries.
  if (!sizeRules.has(size)) sizeRules.set(size, declarations);
}

test("icon buttons keep a token-sized target without shrinking in flex layouts", () => {
  const iconRule = sizeRules.get("icon");

  assert.ok(iconRule, "the scoped icon-size rule should remain present");
  assert.match(iconRule, /min-inline-size:\s*var\(--maivand-plr-spacing-scale-12\)/);
  assert.match(iconRule, /min-block-size:\s*var\(--maivand-plr-spacing-scale-12\)/);
  assert.match(iconRule, /flex-shrink:\s*0/);
});

test("text button sizes keep their established dimensions", () => {
  assert.match(sizeRules.get("sm") ?? "", /min-height:\s*36px/);
  assert.match(sizeRules.get("md") ?? "", /min-height:\s*44px/);
  assert.match(sizeRules.get("lg") ?? "", /min-height:\s*52px/);
});
