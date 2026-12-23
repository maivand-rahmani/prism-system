import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, overflowing, systems, test } from "./harness";
import { isReady, openRecipe, recipes, type RecipeOptions } from "./recipe-harness";

/**
 * Every recipe in every state with every system that can run it: no console
 * error, no axe violation, and nothing wider than the screen, in both themes,
 * both writing directions, and on a phone and a desktop.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const VIEWS: (RecipeOptions & { width: number })[] = [
  { width: 1280, theme: "light", locale: "en" },
  { width: 320, theme: "dark", locale: "en" },
  { width: 390, theme: "light", locale: "fa" },
  { width: 1280, theme: "dark", locale: "fa" },
];
const FIRST_VIEW = "1280px light en";
const PICTURES = fileURLToPath(new URL("../report/recipes", import.meta.url));

for (const system of systems) {
  for (const recipe of recipes.filter((entry) => isReady(entry, system))) {
    test.describe(`${recipe.id} · ${system.id}`, () => {
      for (const state of recipe.states) {
        test(state, async ({ page }) => {
          for (const { width, ...options } of VIEWS) {
            const view = `${width}px ${options.theme} ${options.locale}`;
            await page.setViewportSize({ width, height: 900 });
            const root = await openRecipe(page, system, recipe.id, { ...options, state });
            await expect(page.locator("html")).toHaveAttribute(
              "dir",
              options.locale === "fa" ? "rtl" : "ltr",
            );
            // Pictures for a person to judge the look: every view of the default state.
            if (state === "default" || view === FIRST_VIEW) {
              await page.screenshot({
                path: `${PICTURES}/${recipe.id}.${system.id}.${state}.${view.replaceAll(" ", "-")}.jpg`,
                type: "jpeg",
                quality: 75,
                fullPage: true,
                animations: "disabled",
              });
            }
            expect.soft(await overflowing(page), `${view}: wider than the screen`).toEqual([]);
            await expect(root).not.toBeEmpty();
            if (options.locale === "fa") {
              // Email and password fields stay left-to-right; nothing else may.
              const turned = root.locator('[dir="ltr"]:not(input)');
              expect.soft(await turned.count(), `${view}: parts left in LTR`).toBe(0);
            }
            const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
            const found = violations.flatMap(({ id, nodes }) =>
              nodes.map((node) => `${id} ${node.target.join(" ")}: ${node.any[0]?.message ?? ""}`),
            );
            expect.soft(found, `${view}: accessibility`).toEqual([]);
          }
        });
      }
    });
  }
}

test.describe("Showcase section", () => {
  test("lists every recipe and says what a system lacks", async ({ page }) => {
    await page.goto("/recipes?system=system-b");
    await expect(page.getByRole("heading", { level: 1, name: "Recipes" })).toBeVisible();
    for (const recipe of recipes) {
      await expect(page.getByRole("link", { name: recipe.title, exact: true })).toBeVisible();
    }
    await expect(page.getByText(/^Needs .*Table.*ArrowUpIcon/)).toBeVisible();
  });

  test("a recipe with missing parts is explained, not broken", async ({ page }) => {
    await page.goto("/recipes/data-table?system=system-b");
    await expect(page.getByText("System B cannot show this recipe")).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  test("switching the system changes the preview and the copied import", async ({ page }) => {
    await page.goto("/recipes/contact-form");
    const frame = page.frameLocator("iframe");
    await expect(frame.locator(".maivand-a-button").first()).toBeVisible();
    await page.getByRole("combobox", { name: "Design system" }).click();
    await page.getByRole("option", { name: "Plan Like Rahmani" }).click();
    await expect(frame.locator(".maivand-plr-button").first()).toBeVisible();

    await page.getByRole("tab", { name: "Code" }).click();
    const source = page.getByLabel("Source of contact-form.tsx");
    await expect(source).toContainText('from "@prism-system/ui-system-plr"');
    await expect(source).not.toContainText("prism:system");
  });

  test("a recipe for two platforms offers both sources", async ({ page }) => {
    await page.goto("/recipes/contact-form?system=system-plr&platform=native");
    await page.getByRole("tab", { name: "Code" }).click();
    const source = page.getByLabel("Source of contact-form.tsx");
    await expect(source).toContainText('from "@prism-system/ui-system-plr-native"');
    await page.getByRole("combobox", { name: "Design system" }).click();
    await page.getByRole("option", { name: "System B" }).click();
    await expect(page.getByText("System B has no React Native package yet.")).toBeVisible();
  });

  test("the section itself has no axe violation and no sideways scroll", async ({ page }) => {
    for (const system of systems) {
      for (const path of ["/recipes", "/recipes/settings"]) {
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${path}?system=${system.id}`);
          await expect(page.locator(`[data-system="${system.id}"]`)).toBeVisible();
          const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
          expect.soft(scroll, `${system.id} ${path} ${width}px`).toBeLessThanOrEqual(width);
          const { violations } = await new AxeBuilder({ page })
            .withTags(TAGS)
            .exclude("iframe")
            .analyze();
          const found = violations.flatMap(({ id, nodes }) =>
            nodes.map((node) => `${id} ${node.target.join(" ")}: ${node.any[0]?.message ?? ""}`),
          );
          expect.soft(found, `${system.id} ${path} ${width}px`).toEqual([]);
        }
      }
    }
  });
});
