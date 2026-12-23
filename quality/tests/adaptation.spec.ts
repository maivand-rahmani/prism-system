import type { Page } from "@playwright/test";
import { expect, forSystems, openHarness, OVERLAYS, scenario, systems, test } from "./harness";

/** Viewport, RTL, reduced motion, visible focus, theme, and host-page checks. */

/** Elements whose box leaves the viewport horizontally, scrollable areas aside. */
const overflowing = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const scrolls = (node: Element | null): boolean => {
      for (let current = node; current && current !== document.body;) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(current).overflowX)) return true;
        current = current.parentElement;
      }
      return false;
    };
    return [...document.querySelectorAll("main *")]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        if (box.width === 0 || box.height === 0 || scrolls(node.parentElement)) return false;
        return box.right > width + 1 || box.left < -1;
      })
      .map((node) => {
        const component = node.closest("[data-component]")?.getAttribute("data-component");
        return `${component}: ${node.tagName.toLowerCase()}.${[...node.classList].join(".")}`;
      });
  });

for (const system of systems) {
  test.describe(system.id, () => {
    for (const width of [320, 390, 768, 1280]) {
      for (const dir of ["ltr", "rtl"] as const) {
        test(`fits ${width}px ${dir}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await openHarness(page, system, null, { dir });
          expect([...new Set(await overflowing(page))]).toEqual([]);
          const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
          expect(scroll, "the page must not scroll sideways").toBeLessThanOrEqual(width);
        });
      }
    }

    test("reduced motion leaves nothing moving", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const root = await openHarness(page, system, null);
      await page.waitForTimeout(300);
      const running = () =>
        page.evaluate(() =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === "running")
            .map((animation) => {
              const target = (animation.effect as KeyframeEffect | null)?.target;
              const name = (animation as CSSAnimation).animationName ?? "transition";
              return `${name} on ${target?.className ?? "unknown"}`;
            }),
        );
      expect(await running()).toEqual([]);
      for (const [component, overlay] of Object.entries(OVERLAYS)) {
        if (!system.components.includes(component)) continue;
        await overlay.open(root.locator(`[data-component="${component}"]`));
        await expect(page.getByRole(overlay.role as "dialog").first()).toBeVisible();
        await page.waitForTimeout(150);
        expect(await running(), component).toEqual([]);
        await page.keyboard.press("Escape");
      }
    });

    test("every keyboard stop shows a visible focus change", async ({ page }) => {
      test.setTimeout(60_000);
      await openHarness(page, system, null, { states: false });
      const look = () =>
        page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          // The ring may sit on the control, a wrapper, a sibling mark, or a pseudo-element.
          const nodes = [element, ...element.querySelectorAll("*")];
          let parent = element.parentElement;
          for (let depth = 0; parent && depth < 3; depth += 1, parent = parent.parentElement) {
            nodes.push(parent, ...parent.children);
          }
          const read = () =>
            nodes
              .flatMap((node) =>
                [null, "::before", "::after"].map((pseudo) => {
                  const style = getComputedStyle(node, pseudo);
                  return [
                    style.outlineStyle === "none" ? "" : `${style.outline}${style.outlineOffset}`,
                    style.boxShadow,
                    style.borderColor,
                    style.backgroundColor,
                    style.textDecorationLine,
                  ].join("|");
                }),
              )
              .join("\n");
          const label =
            element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40) ?? "";
          const component = element.closest("[data-component]")?.getAttribute("data-component");
          for (const animation of document.getAnimations()) animation.finish?.();
          const focused = read();
          (element as HTMLElement).blur();
          for (const animation of document.getAnimations()) animation.finish?.();
          const blurred = read();
          (element as HTMLElement).focus();
          return { id: `${component}: ${label}`, visible: focused !== blurred };
        });
      const invisible: string[] = [];
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (let step = 0; step < 150; step += 1) {
        await page.keyboard.press("Tab");
        const stop = await look();
        if (!stop) break;
        if (!stop.visible) invisible.push(stop.id);
      }
      expect(invisible).toEqual([]);
    });

    test("the stylesheet leaves a host page untouched", async ({ page }) => {
      await page.goto(`/${system.id}/host.html`);
      const snapshot = () =>
        page.evaluate(() =>
          [document.documentElement, document.body, ...document.body.querySelectorAll("*")].map(
            (node) => {
              const style = getComputedStyle(node);
              const values: Record<string, string> = {};
              for (const property of style) {
                if (!property.startsWith("--") && property !== "color-scheme") {
                  values[property] = style.getPropertyValue(property);
                }
              }
              return { tag: node.tagName, values };
            },
          ),
        );
      const before = await snapshot();
      await page.addStyleTag({ url: `/${system.id}/system.css` });
      const after = await snapshot();
      const changes = after.flatMap(({ tag, values }, index) =>
        Object.entries(values)
          .filter(([property, value]) => before[index]?.values[property] !== value)
          .map(([property, value]) => `${tag} ${property}: ${value}`),
      );
      expect(changes).toEqual([]);
    });

    test("dark and light are really different themes", async ({ page }) => {
      const canvas = async (theme: "light" | "dark") => {
        const root = await openHarness(page, system, "Input", { theme });
        return scenario(root, "specimen")
          .locator("input")
          .evaluate((node) => getComputedStyle(node).color);
      };
      expect(await canvas("light")).not.toBe(await canvas("dark"));
    });
  });
}

/* RTL mirroring, measured on geometry instead of on CSS source. */

forSystems("Switch", (system) => {
  test("the thumb travels toward the inline end in both directions", async ({ page }) => {
    const side = async (dir: "ltr" | "rtl") => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const root = await openHarness(page, system, "Switch", { dir });
      const control = scenario(root, "on").getByRole("switch");
      return control.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const thumb = element.querySelector("*")?.getBoundingClientRect();
        if (!thumb) throw new Error("the switch has no thumb");
        return thumb.left + thumb.width / 2 > box.left + box.width / 2 ? "right" : "left";
      });
    };
    expect(await side("ltr")).toBe("right");
    expect(await side("rtl")).toBe("left");
  });
});

for (const [component, selector] of [
  ["Select", '[role="combobox"]'],
  ["Accordion", "button"],
  ["Table", "th"],
  ["Timeline", "li"],
] as const) {
  forSystems(component, (system) => {
    test("text starts at the inline start in RTL", async ({ page }) => {
      const root = await openHarness(page, system, component, { dir: "rtl" });
      const align = await root
        .locator(selector)
        .first()
        .evaluate((node) => getComputedStyle(node).textAlign);
      expect(["start", "right", "-webkit-auto", "justify"]).toContain(align);
    });
  });
}
