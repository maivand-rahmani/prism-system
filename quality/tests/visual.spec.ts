import policy from "../visual.config.json" with { type: "json" };
import { expect, openHarness, OVERLAYS, systems, test } from "./harness";

/**
 * Visual regression per component: light and dark on a wide page, light on a
 * phone width. Layers that leave the component's place, such as a dialog or a
 * toast, get a second picture of the whole window while they are open. Baselines are recorded only by the pinned container described in
 * docs/v4/quality.md, because fonts rasterize differently elsewhere.
 *
 * A system without a gate still renders and attaches its screenshots, so its
 * changes stay reviewable without blocking a redesign in progress.
 */
const gates = policy as Record<string, { gate: boolean; reason?: string }>;
const SHOTS = [
  { name: "light", theme: "light", width: 1024 },
  { name: "dark", theme: "dark", width: 1024 },
  { name: "phone", theme: "light", width: 390 },
] as const;
/** A toast is open from the start; the other layers have to be opened. */
const LAYERS: typeof OVERLAYS = { ...OVERLAYS, Toast: { open: async () => {}, role: "status" } };
/** Product components that open a layer, by the name of the button that opens it. */
const PRODUCT_LAYERS: Record<string, string> = {
  CalendarPopover: "2026-12-23",
  Sheet: "Open sheet",
};
/** Shown inside the scenario of `NavList` or `TabBar`. */
const SHARED_SCENARIO = ["NavItem", "TabBarAction", "TabBarItem"];

test("every registered system has a visual policy", () => {
  expect(Object.keys(gates).sort()).toEqual(systems.map((system) => system.id).sort());
  for (const [id, entry] of Object.entries(gates)) {
    expect(entry.gate || Boolean(entry.reason), `${id} needs a reason`).toBe(true);
  }
});

for (const system of systems) {
  test.describe(system.id, () => {
    for (const component of system.components) {
      for (const shot of SHOTS) {
        test(`${component} ${shot.name}`, async ({ page }, testInfo) => {
          await page.setViewportSize({ width: shot.width, height: 900 });
          await page.emulateMedia({ reducedMotion: "reduce" });
          const root = await openHarness(page, system, component, { theme: shot.theme });
          const name = `${system.id}/${component}-${shot.name}.png`;
          if (gates[system.id]?.gate) {
            await expect(root).toHaveScreenshot(name.split("/"));
          } else {
            const body = await root.screenshot({ animations: "disabled" });
            await testInfo.attach(name, { body, contentType: "image/png" });
          }
        });

        const layer = LAYERS[component];
        if (!layer || !gates[system.id]?.gate) continue;
        test(`${component} open ${shot.name}`, async ({ page }) => {
          await page.setViewportSize({ width: shot.width, height: 700 });
          await page.emulateMedia({ reducedMotion: "reduce" });
          await layer.open(await openHarness(page, system, component, { theme: shot.theme }));
          await expect(page.getByRole(layer.role as "dialog").first()).toBeVisible();
          await expect(page).toHaveScreenshot([system.id, `${component}-open-${shot.name}.png`]);
        });
      }
    }

    for (const component of system.product.filter((name) => !SHARED_SCENARIO.includes(name))) {
      for (const shot of SHOTS) {
        test(`product ${component} ${shot.name}`, async ({ page }) => {
          // The moon in SkyScene follows the date.
          await page.clock.setFixedTime(new Date("2026-12-23T12:00:00Z"));
          await page.setViewportSize({ width: shot.width, height: 900 });
          await page.emulateMedia({ reducedMotion: "reduce" });
          const root = await openHarness(page, system, component, { theme: shot.theme });
          const open = PRODUCT_LAYERS[component];
          if (open) {
            await root.getByRole("button", { name: open }).click();
            await expect(page.getByRole("dialog")).toBeVisible();
          }
          const file = [system.id, `product-${component}-${shot.name}.png`];
          await expect(open ? page : root).toHaveScreenshot(file);
        });
      }
    }
  });
}
