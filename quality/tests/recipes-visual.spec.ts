import { existsSync } from "node:fs";
import policy from "../visual.config.json" with { type: "json" };
import { expect, systems, test } from "./harness";
import { isReady, openRecipe, recipes, type RecipeOptions } from "./recipe-harness";

/**
 * How every recipe looks: its default state on a desktop, on a dark phone, and on a
 * right-to-left phone, and every other state on a phone. Baselines are recorded only by
 * the pinned container, like the ones of the components.
 *
 * A system without a gate gets its picture once, for a person to look at, and it is not
 * compared: its look is still changing.
 */
const gates = policy as Record<string, { gate: boolean }>;
type Shot = RecipeOptions & { name: string; width: number };

const DEFAULT_SHOTS: Shot[] = [
  { name: "desktop", width: 1280 },
  { name: "phone-dark", width: 390, theme: "dark" },
  { name: "phone-rtl", width: 390, locale: "fa" },
];
const shotsOf = (states: readonly string[]): Shot[] => [
  ...DEFAULT_SHOTS,
  ...states
    .filter((state) => state !== "default")
    .map((state) => ({ name: `phone-${state}`, width: 390, state })),
];

for (const system of systems) {
  for (const recipe of recipes.filter((entry) => isReady(entry, system))) {
    for (const { name, width, ...options } of shotsOf(recipe.states)) {
      test(`${recipe.id} · ${system.id} · ${name}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 844 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openRecipe(page, system, recipe.id, options);
        const path = ["recipes", system.id, `${recipe.id}-${name}.png`];
        if (gates[system.id]?.gate) {
          await expect(page).toHaveScreenshot(path, { fullPage: true });
          return;
        }
        const file = testInfo.snapshotPath(...path);
        if (!existsSync(file)) {
          await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
        }
      });
    }
  }
}
