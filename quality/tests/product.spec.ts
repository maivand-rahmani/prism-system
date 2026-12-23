import AxeBuilder from "@axe-core/playwright";
import { expect, openHarness, overflowing, systems, test } from "./harness";

/**
 * Components of a system's own `./product` entrypoint. The shared contract does
 * not know them, so their look and promises are checked here, on the same packed
 * artifacts, with the scenarios that the Showcase shows.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const VIEWS = [
  { name: "light on a wide page", theme: "light", dir: "ltr", width: 1280 },
  { name: "dark on a phone width", theme: "dark", dir: "ltr", width: 390 },
  { name: "right to left at 320px", theme: "light", dir: "rtl", width: 320 },
] as const;

for (const system of systems.filter(({ product }) => product.length > 0)) {
  test.describe(system.id, () => {
    for (const component of system.product) {
      for (const { name, width, ...options } of VIEWS) {
        test(`${component}: ${name}`, async ({ page, browserName }) => {
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.setViewportSize({ width, height: 900 });
          await openHarness(page, system, component, options);
          expect(await overflowing(page)).toEqual([]);
          const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
          expect(scroll, "the page must not scroll sideways").toBeLessThanOrEqual(width);
          const moving = await page.evaluate(() =>
            document
              .getAnimations()
              .filter((animation) => animation.playState === "running")
              .filter((animation) => Number(animation.effect?.getComputedTiming().duration) > 1)
              .map((animation) => (animation as CSSAnimation).animationName ?? "transition"),
          );
          expect(moving, "reduced motion leaves nothing moving").toEqual([]);
          if (browserName !== "chromium") return;
          const axe = new AxeBuilder({ page }).withTags(TAGS);
          // A day shows "Mon 21" and is named "Monday, 21 December": the full words of the same date.
          if (component === "DayStrip") axe.disableRules(["label-content-name-mismatch"]);
          const { violations } = await axe.analyze();
          const found = violations.flatMap(({ id, nodes }) =>
            nodes.map((node) => `${id} ${node.target.join(" ")}: ${node.any[0]?.message ?? ""}`),
          );
          expect(found).toEqual([]);
        });
      }
    }
  });
}

const plr = systems.find(({ product }) => product.includes("Calendar"));
if (plr) {
  test.describe(`${plr.id} behavior`, () => {
    test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

    for (const dir of ["ltr", "rtl"] as const) {
      test(`Calendar moves by day, week, and month in ${dir}`, async ({ page }) => {
        const root = await openHarness(page, plr, "Calendar", { dir });
        const day = (name: string) => root.getByRole("button", { name, exact: true });
        await expect(day("Wednesday, December 23, 2026")).toHaveAttribute("aria-current", "date");
        await day("Wednesday, December 23, 2026").focus();
        await page.keyboard.press(dir === "rtl" ? "ArrowLeft" : "ArrowRight");
        await expect(day("Thursday, December 24, 2026")).toBeFocused();
        await page.keyboard.press("ArrowUp");
        await expect(day("Thursday, December 17, 2026")).toBeFocused();
        await page.keyboard.press("Home");
        await expect(day("Monday, December 14, 2026")).toBeFocused();
        await page.keyboard.press("PageDown");
        await expect(day("Thursday, January 14, 2027")).toBeFocused();
        await page.keyboard.press("Enter");
        const chosen = root.getByRole("gridcell", { selected: true });
        await expect(chosen).toHaveCount(1);
        await expect(chosen).toHaveText("14");
      });
    }

    test("Calendar stops at its limits and names a marked day", async ({ page }) => {
      const root = await openHarness(page, plr, "Calendar");
      await expect(
        root.getByRole("button", { name: "Monday, December 21, 2026, all done" }),
      ).toBeVisible();
      await root.getByRole("button", { name: "Previous month" }).click();
      await expect(root.getByRole("button", { name: "Previous month" })).toBeDisabled();
      await expect(
        root.getByRole("button", { name: "Wednesday, November 4, 2026" }),
      ).toBeDisabled();
    });

    test("CalendarPopover starts on the chosen day and gives the focus back", async ({ page }) => {
      const root = await openHarness(page, plr, "CalendarPopover");
      const trigger = root.getByRole("button");
      await trigger.focus();
      await page.keyboard.press("Enter");
      const popover = page.getByRole("dialog", { name: "Choose a day" });
      await expect(popover.getByRole("button", { name: /December 23, 2026/ })).toBeFocused();
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(popover).toHaveCount(0);
      await expect(trigger).toHaveText("2026-12-30");
      await expect(trigger).toBeFocused();
    });

    for (const width of [390, 1280]) {
      test(`Sheet is a named dialog that keeps and returns the focus at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        const root = await openHarness(page, plr, "Sheet");
        const trigger = root.getByRole("button", { name: "Open sheet" });
        await trigger.focus();
        await page.keyboard.press("Enter");
        const sheet = page.getByRole("dialog", { name: "Edit the day" });
        await expect(sheet).toBeInViewport({ ratio: 1 });
        await expect(sheet).toHaveAccessibleDescription("Changes apply to today only.");
        for (let step = 0; step < 4; step += 1) {
          await page.keyboard.press("Tab");
          expect(await sheet.evaluate((node) => node.contains(document.activeElement))).toBe(true);
        }
        await page.keyboard.press("Escape");
        await expect(sheet).toHaveCount(0);
        await expect(trigger).toBeFocused();
      });
    }

    test("a turning page never doubles its fields", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const root = await openHarness(page, plr, "PageFlip");
      await root.getByRole("button", { name: "Next page" }).click();
      expect(await root.getByRole("textbox").count()).toBe(1);
      await expect(root.getByRole("textbox", { name: "Note on page 2" })).toBeVisible();
      await expect(root.getByText("Page 1")).toHaveCount(0);
    });

    test("the current place is announced, and a closed day cannot be chosen", async ({ page }) => {
      let root = await openHarness(page, plr, "NavList");
      await expect(root.getByRole("link", { name: "Today" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      root = await openHarness(page, plr, "DayStrip");
      await expect(root.getByRole("button", { name: /Thursday, 24 December/ })).toBeDisabled();
      await root.getByRole("button", { name: /Monday, 21 December/ }).click();
      await expect(root.getByRole("button", { name: /Monday, 21 December/ })).toHaveAttribute(
        "data-selected",
        "",
      );
    });

    test("a closed SaveBar cannot be reached", async ({ page }) => {
      const root = await openHarness(page, plr, "SaveBar");
      await expect(root.getByText("You have unsaved changes")).toBeVisible();
      await root.getByRole("button", { name: "Save" }).click();
      await expect(root.getByRole("button", { name: "Save" })).toHaveCount(0);
    });
  });
}
