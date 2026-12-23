import { expect, openHarness, OVERLAYS, overflowing, systems, test } from "./harness";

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

    test("every component fits the phone width", async ({ page }) => {
      await openHarness(page, system, null);
      expect(await overflowing(page)).toEqual([]);
    });

    test("controls meet the target size", async ({ page }) => {
      await openHarness(page, system, null);
      const minimum = MINIMUM_TARGET[system.id] ?? 24;
      const small = await page.evaluate((limit) => {
        const selector =
          'button, select, input:not([type="hidden"], [type="range"]), textarea, [role="switch"], [role="checkbox"], [role="radio"], [role="tab"]';
        return [...document.querySelectorAll<HTMLElement>(selector)].flatMap((node) => {
          if (!node.checkVisibility() || node.matches(":disabled, [data-harness-control]")) {
            return [];
          }
          const box = node.getBoundingClientRect();
          // A label is part of the target of the checkbox or radio it names.
          const labels = [...((node as HTMLInputElement).labels ?? [])];
          const named = labels.some((label) => {
            const area = label.getBoundingClientRect();
            const width = Math.max(area.right, box.right) - Math.min(area.left, box.left);
            const height = Math.max(area.bottom, box.bottom) - Math.min(area.top, box.top);
            return width >= limit && height >= limit;
          });
          if (named && node.matches('[type="checkbox"], [type="radio"]')) return [];
          // A pseudo-element may extend the hit area, so probe real hits.
          node.scrollIntoView({ block: "center" });
          const current = node.getBoundingClientRect();
          const x = current.left + current.width / 2;
          const y = current.top + current.height / 2;
          const hits = (dx: number, dy: number) => {
            const target = document.elementFromPoint(x + dx, y + dy);
            return target !== null && node.contains(target);
          };
          // Two pixels of tolerance: a field's border belongs to its wrapper.
          const reach = limit / 2 - 2;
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
