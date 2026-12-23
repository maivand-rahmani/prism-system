import type { Page } from "@playwright/test";
import {
  expect,
  forSystems,
  openHarness,
  OVERLAYS,
  overflowing,
  scenario,
  systems,
  test,
} from "./harness";

/** Viewport, RTL, reduced motion, visible focus, theme, and host-page checks. */

/** Whether the area around the focused element looks different once it loses focus. */
async function focusChangesPixels(page: Page): Promise<boolean> {
  const focused = await page.evaluateHandle(() => document.activeElement as HTMLElement);
  await focused.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const box = await focused.asElement()?.boundingBox();
  if (!box) return false;
  const margin = 8;
  const clip = {
    x: Math.max(0, box.x - margin),
    y: Math.max(0, box.y - margin),
    width: box.width + 2 * margin,
    height: box.height + 2 * margin,
  };
  const shoot = () => page.screenshot({ clip, animations: "disabled", caret: "hide" });
  const before = await shoot();
  await focused.evaluate((element) => element.blur());
  const after = await shoot();
  await focused.evaluate((element) => element.focus());
  return !before.equals(after);
}

for (const system of systems) {
  test.describe(system.id, () => {
    for (const width of [320, 390, 768, 1280]) {
      for (const dir of ["ltr", "rtl"] as const) {
        test(`fits ${width}px ${dir}`, async ({ page, browserName }) => {
          test.fail(
            system.id === "system-plr" && width === 320 && browserName === "firefox",
            "Input; fixed by the redesign on feature/plr-bookmark-brand",
          );
          await page.setViewportSize({ width, height: 900 });
          await openHarness(page, system, null, { dir });
          expect(await overflowing(page)).toEqual([]);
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
            // Systems shorten a transition to 0.01ms so that its end event still fires.
            .filter((animation) => Number(animation.effect?.getComputedTiming().duration) > 1)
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
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openHarness(page, system, null, { states: false });
      const look = () =>
        page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          // Refocusing a date field returns to its first segment, so measure it once.
          if (element.hasAttribute("data-measured")) return { id: "", visible: true };
          element.setAttribute("data-measured", "");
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
          const settle = () => {
            for (const animation of document.getAnimations()) {
              if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
            }
          };
          settle();
          const focused = read();
          (element as HTMLElement).blur();
          settle();
          const blurred = read();
          (element as HTMLElement).focus();
          return { id: `${component}: ${label}`, visible: focused !== blurred };
        });
      const invisible: string[] = [];
      for (let step = 0; step < 150; step += 1) {
        await page.keyboard.press("Tab");
        const stop = await look();
        if (!stop) break;
        // A ring on a browser-drawn part, such as a slider thumb, shows only in pixels.
        if (!stop.visible && !(await focusChangesPixels(page))) invisible.push(stop.id);
      }
      expect(invisible).toEqual([]);
    });

    test("every part a rule names is reached by that rule", async ({ page }) => {
      test.fail(
        system.id === "system-plr",
        "Button spinner; fixed by the redesign on feature/plr-bookmark-brand",
      );
      await openHarness(page, system, null);
      const missed = await page.evaluate(() => {
        // `:where(.x-ui).x-part` and `:where(.x-ui) .x-part`, without any state.
        const plain = /^:where\(\.[\w-]+-ui\)\s?\.([\w-]+)$/;
        const selectors = new Map<string, string[]>();
        const collect = (rules: CSSRuleList) => {
          for (const rule of rules) {
            if (rule instanceof CSSStyleRule) {
              for (const selector of rule.selectorText.split(/,\s*/)) {
                const name = plain.exec(selector)?.[1];
                if (name) selectors.set(name, [...(selectors.get(name) ?? []), selector]);
              }
            } else if ("cssRules" in rule) collect(rule.cssRules as CSSRuleList);
          }
        };
        for (const sheet of document.styleSheets) collect(sheet.cssRules);
        return [...selectors].flatMap(([name, list]) =>
          [...document.getElementsByClassName(name)].some((node) => !node.matches(list.join(",")))
            ? [name]
            : [],
        );
      });
      expect(missed).toEqual([]);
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

    test("the theme attribute switches colors when the tokens differ", async ({ page }) => {
      const canvas = async (theme: "light" | "dark") => {
        const root = await openHarness(page, system, "Input", { theme });
        return scenario(root, "specimen")
          .locator("input")
          .evaluate((node) => getComputedStyle(node).color);
      };
      const changed = (await canvas("light")) !== (await canvas("dark"));
      expect(changed).toBe(system.themesDiffer);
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

for (const system of systems) {
  test(`${system.id}: components follow the page direction`, async ({ page }) => {
    // Radix writes `dir="ltr"` unless told otherwise; ui-core leaves it out.
    const root = await openHarness(page, system, null, { dir: "rtl" });
    const stamped = root.locator('[dir="ltr"]');
    const names = await stamped.evaluateAll((nodes) =>
      nodes.map((node) => node.closest("[data-component]")?.getAttribute("data-component")),
    );
    expect([...new Set(names)]).toEqual([]);
  });
}

/* Behavior that depends on direction: arrow keys, and popups that open in a portal. */

forSystems("Tabs", (system) => {
  test("the left arrow moves forward in RTL, also after the page turns around", async ({
    page,
  }) => {
    const root = scenario(await openHarness(page, system, "Tabs", { dir: "rtl" }), "disabled-tab");
    const tab = (name: string) => root.getByRole("tab", { name });
    await tab("First").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(tab("Third")).toBeFocused();
    await page.evaluate(() => document.documentElement.setAttribute("dir", "ltr"));
    await tab("First").focus();
    await page.keyboard.press("ArrowRight");
    await expect(tab("Third")).toBeFocused();
  });
});

forSystems("ToggleGroup", (system) => {
  test("the left arrow moves forward in RTL", async ({ page }) => {
    const root = scenario(
      await openHarness(page, system, "ToggleGroup", { dir: "rtl" }),
      "specimen",
    );
    await root.getByText("Day").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(root.getByText("Week")).toBeFocused();
  });
});

forSystems("TreeView", (system) => {
  test("the left arrow expands and the right arrow collapses in RTL", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "TreeView", { dir: "rtl" }), "specimen");
    const week = root.locator('[role="treeitem"][aria-expanded]');
    await week.focus();
    await page.keyboard.press("ArrowRight");
    await expect(week).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowLeft");
    await expect(week).toHaveAttribute("aria-expanded", "true");
  });
});

for (const component of ["Select", "DropdownMenu"] as const) {
  forSystems(component, (system) => {
    test("the popup takes the direction of its trigger", async ({ page }) => {
      const root = await openHarness(page, system, component, { dir: "rtl" });
      const { open, role } = OVERLAYS[component]!;
      await open(root);
      await expect(page.getByRole(role as "menu")).toHaveCSS("direction", "rtl");
    });
  });
}

forSystems("Toast", (system) => {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`the close button stays clear of the text in ${dir}`, async ({ page }) => {
      // Fails or passes with the width of the fallback font, so it cannot be an expected failure.
      test.fixme(
        system.id === "system-plr" && dir === "rtl",
        "fixed by the redesign on feature/plr-bookmark-brand",
      );
      await openHarness(page, system, "Toast", { dir });
      const overlap = await page
        .getByRole("status")
        .filter({ hasText: "Draft saved" })
        .evaluate((toast) => {
          const close = toast.querySelector("button")?.getBoundingClientRect();
          const title = toast.querySelector("h5");
          if (!close || !title) throw new Error("the toast needs a title and a close button");
          const range = document.createRange();
          range.selectNodeContents(title);
          const text = range.getBoundingClientRect();
          return text.right > close.left && text.left < close.right;
        });
      expect(overlap).toBe(false);
    });
  }
});
