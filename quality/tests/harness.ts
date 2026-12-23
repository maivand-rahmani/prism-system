import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test as base, expect, type Locator, type Page } from "@playwright/test";

type RegistryEntry = { id: string; name: string; packagePath: string; uiClass: string };
type Manifest = { components: Record<string, { variants: string[]; sizes: string[] }> };

const repo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const json = <T>(path: string): T => JSON.parse(readFileSync(repo(path), "utf8")) as T;

/** Registered systems with the component names their shipped manifest declares. */
export const systems = json<{ designSystems: RegistryEntry[] }>(
  "config/design-systems.json",
).designSystems.map((entry) => {
  const manifest = json<Manifest>(`${entry.packagePath}/design-system.json`);
  return { ...entry, components: Object.keys(manifest.components) };
});

export type System = (typeof systems)[number];

export type HarnessOptions = {
  theme?: "light" | "dark";
  dir?: "ltr" | "rtl";
  density?: "compact" | "spacious";
  states?: boolean;
};

/** Every test fails on a page error or a console error, React warnings included. */
export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(`console: ${message.text()}`);
      });
      await use();
      expect(errors, "the page must not report errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function openHarness(
  page: Page,
  system: System,
  component: string | null,
  options: HarnessOptions = {},
): Promise<Locator> {
  const query = new URLSearchParams();
  if (component) query.set("component", component);
  if (options.theme) query.set("theme", options.theme);
  if (options.dir) query.set("dir", options.dir);
  if (options.density) query.set("density", options.density);
  if (options.states === false) query.set("states", "0");
  await page.goto(`/${system.id}/index.html?${query}`);
  await page.evaluate(() => document.fonts.ready);
  const root = component
    ? page.locator(`[data-component="${component}"]`)
    : page.locator("main.quality-page");
  await expect(root).toBeVisible();
  return root;
}

export const scenario = (root: Locator, id: string) => root.locator(`[data-scenario="${id}"]`);

/** Run `define` for each system that declares `component`. */
export function forSystems(component: string, define: (system: System) => void) {
  for (const system of systems) {
    if (system.components.includes(component)) {
      base.describe(`${system.id} ${component}`, () => define(system));
    }
  }
}

/** Overlays each component opens, by the accessible name of its trigger. */
export const OVERLAYS: Record<string, { open: (root: Locator) => Promise<void>; role: string }> = {
  Dialog: { open: (root) => root.getByRole("button", { name: "Open" }).click(), role: "dialog" },
  AlertDialog: {
    open: (root) => root.getByRole("button", { name: "Review example" }).click(),
    role: "alertdialog",
  },
  Popover: {
    open: (root) => root.getByRole("button", { name: "Open note" }).click(),
    role: "dialog",
  },
  DropdownMenu: {
    open: (root) => root.getByRole("button", { name: "Actions" }).click(),
    role: "menu",
  },
  Select: {
    open: (root) => scenario(root, "specimen").getByRole("combobox").click(),
    role: "listbox",
  },
  Combobox: {
    open: async (root) => {
      const input = scenario(root, "specimen").getByRole("combobox");
      await input.focus();
      await input.press("ArrowDown");
    },
    role: "listbox",
  },
  Tooltip: {
    open: (root) => root.getByRole("button", { name: "Point or focus" }).focus(),
    role: "tooltip",
  },
};
