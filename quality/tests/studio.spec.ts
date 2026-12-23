import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, systems, test } from "./harness";

/** Prism Studio in the built Showcase, driven the way a person uses it. */
const STUDIO = "http://127.0.0.1:4311/studio";
const repo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const rail = (page: Page, name: string | RegExp) =>
  page.getByRole("navigation", { name: "Tokens" }).getByRole("button", { name });
const preview = (page: Page, title: string | RegExp = /^Draft/): FrameLocator =>
  page.getByRole("figure").filter({ hasText: title }).frameLocator("iframe");
const pick = async (page: Page, label: string, option: string | RegExp) => {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option }).first().click();
};
const openColor = (page: Page, name: string, theme: "light" | "dark") =>
  page.getByRole("button", { name: new RegExp(`^${name}, ${theme}`) }).click();
const setValue = async (page: Page, label: string, value: string) => {
  const field = page.getByLabel(label, { exact: true });
  await field.fill(value);
  await field.press("Enter");
};
const primary = "themes.light.color.action.primary value";

async function open(page: Page, query = "") {
  await page.goto(`${STUDIO}${query}`);
  await expect(preview(page).getByRole("heading", { level: 1 })).toBeVisible();
}

for (const system of systems) {
  test(`${system.id}: an edit repaints only the draft`, async ({ page }) => {
    await open(page, `?system=${system.id}`);
    await page.getByRole("radio", { name: "Both" }).click();
    const button = (title: string | RegExp) =>
      preview(page, title).getByRole("button", { name: "New task" });
    await expect(button(/^Published/)).toBeVisible();
    const color = (title: string | RegExp) =>
      button(title).evaluate((node) => getComputedStyle(node).backgroundColor);
    const before = await color(/^Published/);
    await openColor(page, "action.primary", "light");
    await setValue(page, primary, "#123456");
    await expect.poll(() => color(/^Draft/)).toBe("rgb(18, 52, 86)");
    expect(await color(/^Published/)).toBe(before);
  });
}

test("undo, redo, and reset follow the draft from the keyboard", async ({ page }) => {
  await open(page, "?system=system-a");
  await openColor(page, "action.primary", "light");
  await setValue(page, primary, "#123456");
  await setValue(page, primary, "#654321");
  await rail(page, /^Color/).focus();
  const cell = page.getByRole("button", { name: /^action.primary, light/ });
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cell).toContainText("#123456");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cell).toContainText("#1b211c");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(cell).toContainText("#123456");
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Reset" }).click();
  await expect(cell).toContainText("#1b211c");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(cell).toContainText("#123456");
});

test("a slider drag is one undo step", async ({ page }) => {
  await open(page, "?system=system-a");
  await openColor(page, "surface.canvas", "light");
  const slider = page.getByRole("slider", { name: "Lightness" });
  await slider.focus();
  for (let step = 0; step < 6; step += 1) await slider.press("ArrowLeft");
  const cell = page.getByRole("button", { name: /^surface.canvas, light/ });
  await expect(cell).not.toContainText("#f3f1ea");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(cell).toContainText("#f3f1ea");
});

test("an invalid value is explained, blocks export, and keeps the preview alive", async ({
  page,
}) => {
  await open(page);
  await rail(page, "Radius").click();
  const field = page.getByRole("textbox", { name: "radius.md", exact: true });
  await field.fill("round");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(/must be a valid length/);
  await expect(preview(page).getByRole("heading", { name: "Today" })).toBeVisible();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("cannot be exported yet");
  await expect(dialog.getByRole("button", { name: /Save/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Review problems" }).click();
  await expect(page.getByRole("heading", { name: "Problems" })).toBeVisible();
});

test("a contrast warning offers a color that clears it", async ({ page }) => {
  await open(page, "?system=system-a");
  await rail(page, /^Problems/).click();
  await expect(page.getByText(/text.muted on surface.sunken \(light\) is/)).toBeVisible();
  await page.getByRole("button", { name: /^Use #\w+ for text.muted/ }).click();
  await expect(page.getByText("No problems found.")).toBeVisible();
  await expect(rail(page, /^Changes/)).toContainText("1");
});

test("a linked token follows its target, and unlinking keeps the value", async ({ page }) => {
  await open(page);
  await rail(page, "Radius").click();
  await page.getByRole("button", { name: "Details of radius.lg" }).click();
  await pick(page, "Value comes from", "radius.sm");
  await expect(page.getByText("= radius.sm")).toBeVisible();
  const field = page.getByRole("textbox", { name: "radius.sm", exact: true });
  await field.fill("1.5rem");
  await field.press("Enter");
  const variable = (name: string) =>
    preview(page)
      .locator("main")
      .evaluate((node, key) => getComputedStyle(node).getPropertyValue(key), name);
  await expect.poll(() => variable("--prism-radius-lg")).toBe("1.5rem");
  await pick(page, "Value comes from", "This token");
  await expect(page.getByRole("textbox", { name: "radius.lg", exact: true })).toHaveValue("1.5rem");
});

test("the package's own overrides stay visible in the preview and are named", async ({ page }) => {
  // System A sets its dark shadows in its own CSS. A preview that let the draft
  // win there would promise a change the built package never makes.
  await open(page, "?system=system-a");
  await page.getByRole("radio", { name: "Dark" }).click();
  await rail(page, "Elevation").click();
  const field = page.getByRole("textbox", { name: "shadow.md", exact: true });
  await field.fill("0 0 0 9px #ff0000");
  await field.press("Enter");
  await page.getByRole("button", { name: "Details of shadow.md" }).click();
  await expect(page.getByText(/own CSS sets another value in the dark theme/)).toBeVisible();
  const shadow = () =>
    preview(page)
      .locator("main")
      .evaluate((node) => getComputedStyle(node).getPropertyValue("--maivand-a-shadow-md"));
  expect(await shadow()).not.toContain("9px");
  await page.getByRole("radio", { name: "Light" }).click();
  await expect.poll(shadow).toContain("9px");
});

test("the reach of a token names project components too", async ({ page }) => {
  await open(page);
  await openColor(page, "action.primary", "light");
  const details = page.locator(".studio-details");
  await details.getByText(/\d+ components/).click();
  await expect(details).toContainText("WeekStreak");
  await details.getByRole("button", { name: "Show where used" }).click();
  const button = preview(page).getByRole("button", { name: "New task" });
  await expect(button).toHaveCSS("outline-color", "rgb(214, 36, 159)");
});

test("a draft survives a reload and an import can be undone", async ({ page }) => {
  await open(page);
  await openColor(page, "action.primary", "light");
  await setValue(page, primary, "#123456");
  await page.reload();
  await expect(page.getByText("Your draft from this browser is open")).toBeVisible();
  await expect(page.getByRole("button", { name: /^action.primary, light/ })).toContainText(
    "#123456",
  );

  await page.getByRole("button", { name: "Import" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Or paste the JSON").fill('{"schemaVersion": 1}');
  await dialog.getByRole("button", { name: "Import" }).click();
  await expect(dialog.getByRole("alert")).toContainText("missing required group");
  await dialog
    .getByLabel("Or paste the JSON")
    .fill(readFileSync(repo("packages/system-b/tokens.source.json"), "utf8"));
  await dialog.getByRole("button", { name: "Import" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Changes" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(rail(page, /^Changes/)).toContainText("1");
});

test("a new system exports a file the generator turns into that package", async ({ page }) => {
  await open(page);
  await pick(page, "Design system", "New system…");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Create draft" }).click();
  await expect(dialog).toContainText("Give the system a name.");
  await dialog.getByLabel("Name").fill("Harbor Light");
  await expect(dialog.getByLabel("Id")).toHaveValue("harbor-light");
  await dialog.getByRole("button", { name: "Create draft" }).click();
  await expect(preview(page).locator("main")).toHaveAttribute("data-system", "starter");
  await openColor(page, "action.primary", "light");
  await setValue(page, primary, "#7a2f5b");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const commands = page.getByLabel("Commands");
  await expect(commands).toContainText("--platforms web,native");
  await page.getByRole("tab", { name: "React Native", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText(
    "packages/harbor-light-native/src/tokens/index.ts",
  );
  const nativeShown = await page.getByRole("tabpanel").locator("pre").textContent();
  await page.getByRole("tab", { name: "CSS", exact: true }).click();
  const shown = await page.getByRole("tabpanel").locator("pre").textContent();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save tokens.source.json" }).click(),
  ]);
  const output = mkdtempSync(join(tmpdir(), "prism-studio-"));
  try {
    const result = spawnSync(
      process.execPath,
      [
        repo("scripts/create-design-system.mjs"),
        "harbor-light",
        "--name",
        "Harbor Light",
        "--platforms",
        "web,native",
        "--tokens",
        await file.path(),
        "--output",
        output,
        "--no-register",
      ],
      { encoding: "utf8" },
    );
    expect(result.stderr).toBe("");
    const css = readFileSync(join(output, "packages/harbor-light/src/styles/tokens.css"), "utf8");
    expect(css).toBe(shown);
    expect(css).toContain("--maivand-harbor-light-color-action-primary: #7a2f5b;");
    const nativeTokens = "packages/harbor-light-native/src/tokens/index.ts";
    expect(readFileSync(join(output, nativeTokens), "utf8")).toBe(nativeShown);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("the preview changes language direction, theme, width, and state", async ({ page }) => {
  await open(page);
  await pick(page, "Sample language", /فارسی/);
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.getByRole("radio", { name: "390" }).click();
  await pick(page, "What to preview", "List");
  await pick(page, "Screen state", "Error");
  const root = preview(page).locator("html");
  await expect(root).toHaveAttribute("dir", "rtl");
  await expect(root).toHaveAttribute("data-prism-theme", "dark");
  await expect(preview(page).getByText("بارگذاری نشد")).toBeVisible();
  expect(await root.evaluate((node) => node.ownerDocument.defaultView?.innerWidth)).toBe(390);
  // The tool itself keeps its own theme and direction.
  await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
});

for (const theme of ["light", "dark"] as const) {
  test(`has no serious axe violation in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("prism-theme", value), theme);
    await open(page);
    const scan = async (where: string) => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .exclude("iframe")
        // These swatches show the edited pair itself, a failing one included.
        .exclude(".studio-sample")
        .analyze();
      expect(
        violations.map(({ id, nodes }) => `${where} ${id} ${nodes[0]?.target.join(" ")}`),
      ).toEqual([]);
    };
    for (const section of ["Typography", "Spacing", "Radius", "Elevation", "Motion", "Layers"]) {
      await rail(page, section).click();
      await scan(section);
    }
    await page.getByRole("button", { name: "Details of layers.base" }).click();
    await rail(page, "Color").click();
    await openColor(page, "text.muted", "light");
    await scan("Color details");
    await rail(page, /^Problems/).click();
    await scan("Problems");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await scan("Export");
  });
}

for (const width of [320, 768, 1024]) {
  test(`fits ${width}px and reaches both panes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(STUDIO);
    await openColor(page, "text.muted", "light");
    const scroll = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await scroll()).toBeLessThanOrEqual(width);
    const switcher = page.getByRole("radio", { name: "Preview", exact: true });
    if (await switcher.isVisible()) await switcher.click();
    await expect(preview(page).getByRole("heading", { level: 1 })).toBeVisible();
    expect(await scroll()).toBeLessThanOrEqual(width);
  });
}
