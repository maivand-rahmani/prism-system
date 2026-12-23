import { expect, openHarness, OVERLAYS, systems, test } from "./harness";

/**
 * Coarse-pointer checks in an emulated phone. They prove the CSS answers
 * `pointer: coarse` and a narrow viewport. They do not prove a real device:
 * the on-screen keyboard, safe areas, and iOS zoom need one.
 */

/** WCAG 2.2 AA minimum; System A promises 44px in MOBILE.md. */
const MINIMUM_TARGET: Record<string, number> = { "system-a": 44 };

for (const system of systems) {
  test.describe(system.id, () => {
    test("the emulated phone reports a coarse pointer", async ({ page }) => {
      await openHarness(page, system, "Button");
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    });

    test("controls meet the target size", async ({ page }) => {
      await openHarness(page, system, null);
      const minimum = MINIMUM_TARGET[system.id] ?? 24;
      const small = await page.evaluate((limit) => {
        const selector =
          'button, select, input:not([type="hidden"]), textarea, [role="switch"], [role="checkbox"], [role="radio"], [role="tab"]';
        return [...document.querySelectorAll<HTMLElement>(selector)].flatMap((node) => {
          if (!node.checkVisibility() || node.matches(":disabled")) return [];
          // A label or a pseudo-element may extend the hit area: probe real hits.
          const box = node.getBoundingClientRect();
          node.scrollIntoView({ block: "center" });
          const current = node.getBoundingClientRect();
          const x = current.left + current.width / 2;
          const y = current.top + current.height / 2;
          const hits = (dx: number, dy: number) => {
            const target = document.elementFromPoint(x + dx, y + dy);
            const label = target?.closest("label");
            return (
              target !== null &&
              (node.contains(target) ||
                target === node ||
                (label !== null && label !== undefined && label.control === node))
            );
          };
          const reach = limit / 2 - 1;
          const wide = hits(-reach, 0) && hits(reach, 0);
          const tall = hits(0, -reach) && hits(0, reach);
          if (wide && tall) return [];
          const component = node.closest("[data-component]")?.getAttribute("data-component");
          const name = node.getAttribute("aria-label") ?? node.textContent?.trim();
          return [`${component}: ${name} ${Math.round(box.width)}×${Math.round(box.height)}`];
        });
      }, minimum);
      expect(small, `targets under ${minimum}px`).toEqual([]);
    });

    test("overlays stay inside a phone viewport", async ({ page }) => {
      const root = await openHarness(page, system, null);
      const viewport = page.viewportSize();
      if (!viewport) throw new Error("the project must set a viewport");
      for (const [component, overlay] of Object.entries(OVERLAYS)) {
        if (!system.components.includes(component)) continue;
        await overlay.open(root.locator(`[data-component="${component}"]`));
        const surface = page.getByRole(overlay.role as "dialog").first();
        await expect(surface).toBeVisible();
        await page.waitForTimeout(400);
        const box = await surface.boundingBox();
        expect(box?.x ?? -1, `${component} left edge`).toBeGreaterThanOrEqual(-1);
        expect((box?.x ?? 0) + (box?.width ?? 0), `${component} right edge`).toBeLessThanOrEqual(
          viewport.width + 1,
        );
        await page.keyboard.press("Escape");
        await page.waitForTimeout(250);
      }
    });
  });
}
