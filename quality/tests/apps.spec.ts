import AxeBuilder from "@axe-core/playwright";
import { expect, systems, test } from "./harness";

/** The built Showcase and Reference App, as a visitor gets them. */
const SHOWCASE = "http://127.0.0.1:4311";
const REFERENCE = "http://127.0.0.1:4312";

test.describe("Showcase", () => {
  for (const system of systems) {
    test(`${system.id}: every section opens without errors`, async ({ page }) => {
      await page.goto(`${SHOWCASE}/showcase/${system.id}`);
      await expect(page.locator("main.showcase-shell")).toHaveAttribute("data-system", system.id);
      for (const [tab, heading] of [
        ["Required", "Required components"],
        ["Additional", "Additional capabilities"],
        ["Icons", null],
        ["Foundations", null],
      ] as const) {
        await page
          .getByRole("tab", { name: new RegExp(`^${tab}`) })
          .first()
          .click();
        const panel = page.locator(".showcase-panel").first();
        await expect(panel).not.toBeEmpty();
        if (heading) await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      }
    });

    test(`${system.id}: the variants dialog opens and closes`, async ({ page }) => {
      await page.goto(`${SHOWCASE}/showcase/${system.id}`);
      const open = page.getByRole("button", { name: "Open all Button variants" });
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Button variants" });
      await expect(dialog.getByRole("button", { name: /primary · md/ })).toBeVisible();
      await dialog.getByRole("button", { name: "Done" }).click();
      await expect(dialog).toHaveCount(0);
    });

    test(`${system.id}: a project component follows the active system`, async ({ page }) => {
      await page.goto(`${SHOWCASE}/showcase/${system.id}`);
      await page
        .getByRole("tab", { name: /^Additional/ })
        .first()
        .click();
      const project = page.getByRole("region", { name: "Project components" });
      const week = project.getByRole("list", { name: "Reading, this week", exact: true });
      await expect(week).toHaveCSS("background-color", /^(?!rgba\(0, 0, 0, 0\))/);
      await expect(week.getByRole("listitem")).toHaveCount(7);
      await project.getByRole("button", { name: "Monday, done" }).click();
      await expect(project.getByRole("button", { name: "Monday, missed" })).toBeVisible();
    });

    test(`${system.id}: a component is found by name and has its own page`, async ({ page }) => {
      await page.goto(`${SHOWCASE}/showcase/${system.id}`);
      const result = page.getByRole("link", { name: "WeekStreak" });
      await expect(async () => {
        // Text typed before the page is interactive is not searched; WebKit gets there late.
        await page.getByRole("searchbox", { name: "Find a component" }).fill("");
        await page.getByRole("searchbox", { name: "Find a component" }).fill("streak");
        await expect(result).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 15_000 });
      await result.click();
      await expect(page).toHaveURL(new RegExp(`/${system.id}/components/habit-kit.WeekStreak$`));
      await expect(page.getByRole("heading", { level: 1, name: "WeekStreak" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Tokens it reads" })).toContainText(
        "color.action.primary",
      );
      await page.goto(`${SHOWCASE}/showcase/${system.id}/components/Button`);
      await expect(page.getByRole("region", { name: "Example" })).toContainText("Save");
      await expect(page.getByRole("region", { name: "Import" })).toContainText(
        `import { Button } from "@prism-system/ui-${system.id}";`,
      );
    });

    if (system.product.length > 0) {
      test(`${system.id}: every product component has a live example`, async ({ page }) => {
        // One by one through every component: about 70 s in WebKit on the CI runner.
        test.setTimeout(240_000);
        await page.goto(`${SHOWCASE}/showcase/${system.id}`);
        await page
          .getByRole("tab", { name: /^Additional/ })
          .first()
          .click();
        for (const name of system.product) {
          await page.locator(`#extension-${system.id}-${name}`).getByRole("button").first().click();
          const preview = page.getByRole("region", { name: `${name} preview`, exact: true });
          await expect(preview.locator(`[class*="${system.uiClass}"]`).first()).toBeAttached();
          await expect(preview.locator(".extension-status-copy")).toHaveCount(0);
        }
      });
    }

    for (const width of [320, 1280]) {
      test(`${system.id}: no sideways scroll at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${SHOWCASE}/showcase/${system.id}`);
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scroll).toBeLessThanOrEqual(width);
      });
    }
  }

  test("the saved theme applies before hydration and survives a reload", async ({ page }) => {
    await page.goto(`${SHOWCASE}/showcase/system-a`);
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    // Firefox reports the links that a reload stops loading as errors.
    await page.waitForLoadState("networkidle");
    await page.reload({ waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-prism-theme", "dark");
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
  });

  test("switching the system changes the address", async ({ page }) => {
    await page.goto(`${SHOWCASE}/showcase/system-a`);
    await page.getByRole("combobox", { name: "Active system" }).click();
    await page.getByRole("option", { name: "System B" }).click();
    await expect(page).toHaveURL(/\/showcase\/system-b$/);
  });

  test("an unknown system or component is a 404", async ({ request }) => {
    const component = `${SHOWCASE}/showcase/system-a/components/Nope`;
    expect((await request.get(component)).status()).toBe(404);
    expect((await request.get(`${SHOWCASE}/showcase/nope`)).status()).toBe(404);
  });
});

test.describe("Reference App", () => {
  test("switches systems without a reload or an error", async ({ page }) => {
    await page.goto(REFERENCE);
    for (const system of systems) {
      await page.getByRole("combobox", { name: "Design system selector" }).click();
      await page.getByRole("option", { name: system.name }).click();
      await expect(page.locator(`.${system.uiClass}`).first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Good morning");
    }
  });

  for (const width of [320, 1280]) {
    test(`has no serious axe violation or sideways scroll at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(REFERENCE);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(width);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      const found = violations.flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id} ${node.target.join(" ")}: ${node.any[0]?.message ?? ""}`),
      );
      expect(found).toEqual([]);
    });
  }
});
