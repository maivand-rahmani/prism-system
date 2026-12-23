import { expect, openHarness, OVERLAYS, overflowing, systems, test } from "./harness";

/**
 * Coarse-pointer checks in an emulated phone. They prove the CSS answers
 * `pointer: coarse` and a narrow viewport. They do not prove a real device:
 * the on-screen keyboard, safe areas, and iOS zoom need one.
 */

/** WCAG 2.2 AA minimum; System A promises 44px in MOBILE.md. */
const MINIMUM_TARGET: Record<string, number> = { "system-a": 44 };

/**
 * Controls whose real hit area is smaller than `limit`, measured by walking out
 * from the center until another element answers. Runs in the page.
 */
function smallTargets(limit: number): string[] {
  const selector = [
    "button",
    "select",
    'input:not([type="hidden"], [type="range"])',
    "textarea",
    '[role="switch"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="tab"]',
  ].join(", ");
  return [...document.querySelectorAll<HTMLElement>(selector)].flatMap((node) => {
    if (!node.checkVisibility() || node.matches(":disabled, [data-harness-control]")) return [];
    node.scrollIntoView({ block: "center" });
    const box = node.getBoundingClientRect();
    // A label is part of the target of the checkbox or radio it names.
    if (node.matches('[type="checkbox"], [type="radio"]')) {
      const labels = [...((node as HTMLInputElement).labels ?? [])];
      const covered = labels.some((label) => {
        const area = label.getBoundingClientRect();
        const width = Math.max(area.right, box.right) - Math.min(area.left, box.left);
        const height = Math.max(area.bottom, box.bottom) - Math.min(area.top, box.top);
        return width >= limit && height >= limit;
      });
      if (covered) return [];
    }
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const extent = (dx: number, dy: number) => {
      let distance = 0;
      while (distance < limit) {
        const hit = document.elementFromPoint(x + dx * (distance + 1), y + dy * (distance + 1));
        if (!hit || !node.contains(hit)) break;
        distance += 1;
      }
      return distance;
    };
    const width = extent(-1, 0) + extent(1, 0);
    const height = extent(0, -1) + extent(0, 1);
    // A field's border belongs to its wrapper, and whole-pixel steps lose up to one more.
    if (width >= limit - 3 && height >= limit - 3) return [];
    const component = node.closest("[data-component]")?.getAttribute("data-component");
    const name = node.getAttribute("aria-label") ?? node.textContent?.trim();
    const visible = `${Math.round(box.width)}×${Math.round(box.height)}`;
    return [`${component}: ${name} hit ${width}×${height}, visible ${visible}`];
  });
}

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
      test.setTimeout(120_000);
      const minimum = MINIMUM_TARGET[system.id] ?? 24;
      const small: string[] = [];
      for (const component of system.components) {
        await openHarness(page, system, component);
        small.push(...(await page.evaluate(smallTargets, minimum)));
      }
      expect(small, `targets under ${minimum}px`).toEqual([]);
    });

    test("overlays stay inside a phone viewport", async ({ page }) => {
      const viewport = page.viewportSize();
      if (!viewport) throw new Error("the project must set a viewport");
      for (const [component, overlay] of Object.entries(OVERLAYS)) {
        if (!system.components.includes(component)) continue;
        await overlay.open(await openHarness(page, system, component));
        const surface = page.getByRole(overlay.role as "dialog").first();
        await expect(surface).toBeVisible();
        await page.waitForTimeout(400);
        const box = await surface.boundingBox();
        expect(box?.x ?? -1, `${component} left edge`).toBeGreaterThanOrEqual(-1);
        expect((box?.x ?? 0) + (box?.width ?? 0), `${component} right edge`).toBeLessThanOrEqual(
          viewport.width + 1,
        );
      }
    });
  });
}
