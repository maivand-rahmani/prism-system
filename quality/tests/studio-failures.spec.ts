import type { Page } from "@playwright/test";
import { expect, overflowing, systems, test } from "./harness";

/** What Prism Studio does when something is wrong, missing, or refused. */
const STUDIO = "http://127.0.0.1:4311/studio";
const KEY = "prism-studio:v1:";

const rail = (page: Page, name: string | RegExp) =>
  page.getByRole("navigation", { name: "Tokens" }).getByRole("button", { name });
const draft = (page: Page) =>
  page
    .getByRole("figure")
    .filter({ hasText: /^Draft/ })
    .frameLocator("iframe");
const keep = (page: Page, id: string, text: string) =>
  page.addInitScript(([key, value]) => localStorage.setItem(key!, value!), [KEY + id, text]);

async function open(page: Page, query = "") {
  await page.goto(`${STUDIO}${query}`);
  await expect(draft(page).getByRole("heading", { level: 1 })).toBeVisible();
}

for (const [title, text] of [
  ["cut off", "{"],
  ["of another kind", "5"],
  ["without tokens", '{"document":null,"baseFingerprint":"x"}'],
] as const) {
  test(`a stored draft that is ${title} opens the published system`, async ({ page }) => {
    await keep(page, "system-a", text);
    await open(page, "?system=system-a");
    await expect(page.getByRole("button", { name: /^action.primary, light/ })).toContainText(
      "#1b211c",
    );
    await expect(page.getByText(/^Your draft from this browser/)).toHaveCount(0);
    await expect(rail(page, /^Problems/)).not.toContainText("error");
  });
}

test("a draft of an older package version says so", async ({ page }) => {
  await open(page, "?system=system-a");
  await page.getByRole("button", { name: /^action.primary, light/ }).click();
  const field = page.getByLabel("themes.light.color.action.primary value", { exact: true });
  await field.fill("#123456");
  await field.press("Enter");
  await expect(page.getByRole("button", { name: /^action.primary, light/ })).toContainText(
    "#123456",
  );
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...stored, baseFingerprint: "older" }));
  }, `${KEY}system-a`);
  await page.reload();
  await expect(page.getByText("The package changed since this draft was started")).toBeVisible();
});

test("a browser that refuses storage is named, and editing still works", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await open(page, "?system=system-a");
  await page.getByRole("button", { name: /^action.primary, light/ }).click();
  const field = page.getByLabel("themes.light.color.action.primary value", { exact: true });
  await field.fill("#123456");
  await field.press("Enter");
  await expect(page.getByText("This browser cannot keep the draft")).toBeVisible();
  await expect(draft(page).getByRole("button", { name: "New task" })).toHaveCSS(
    "background-color",
    "rgb(18, 52, 86)",
  );
});

test("a file that is not a token source is refused whole", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Import" }).click();
  const dialog = page.getByRole("dialog");
  const text = dialog.getByLabel("Or paste the JSON");
  for (const [content, reason] of [
    ["not json", /not valid JSON/],
    ["[]", /.+/],
    ['{"name":"some-package","version":"1.0.0"}', /missing required group|unknown/i],
  ] as const) {
    await text.fill(content);
    await dialog.getByRole("button", { name: "Import" }).click();
    await expect(dialog.getByRole("alert")).toContainText(reason);
  }
  await dialog.getByLabel("File").setInputFiles({
    name: "photo.json",
    mimeType: "application/json",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
  });
  await expect(dialog.getByRole("alert")).toContainText(/not valid JSON/);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
});

test("a new system cannot take a used or impossible id", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox", { name: "Design system", exact: true }).click();
  await page.getByRole("option", { name: "New system…" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Mine");
  for (const [id, reason] of [
    ["system-a", "This id is already used."],
    ["showcase", "This id is already used."],
    ["Harbor Light", "Use lowercase letters"],
    ["../escape", "Use lowercase letters"],
  ] as const) {
    await dialog.getByLabel("Id").fill(id);
    await dialog.getByRole("button", { name: "Create draft" }).click();
    await expect(dialog.getByLabel("Id")).toHaveAccessibleDescription(new RegExp(reason));
  }
  await expect(dialog).toBeVisible();
});

test("an unknown system in the address opens a real one", async ({ page }) => {
  await open(page, "?system=system-that-is-gone");
  await expect(page).toHaveURL(new RegExp(`system=${systems[0]?.id}$`));
});

test("the web preview is never presented as a native one", async ({ page }) => {
  for (const system of systems) {
    await open(page, `?system=${system.id}`);
    await expect(page.getByText(/This preview is web only\./)).toBeVisible();
  }
});

for (const system of systems) {
  test(`${system.id}: every screen and the gallery render at every state and width`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    // The harness fails this test on any error the page or its frame reports.
    await open(page, `?system=${system.id}`);
    const root = draft(page).locator("main");
    const pick = async (label: string, option: string) => {
      await page.getByRole("combobox", { name: label, exact: true }).click();
      await page.getByRole("option", { name: option, exact: true }).click();
    };
    await page.getByRole("radio", { name: "390" }).click();
    for (const screen of ["Dashboard", "List", "Form", "Sign in"]) {
      await pick("What to preview", screen);
      for (const state of ["Loading", "Empty", "Error", "Ready"]) {
        await pick("Screen state", state);
        await expect(root, `${screen} ${state}`).not.toBeEmpty();
        const sideways = await root.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect.soft(sideways, `${screen} ${state} scrolls sideways`).toBeLessThanOrEqual(0);
      }
    }
    await pick("What to preview", "All components");
    await expect(root.locator(".preview-component").first()).toBeVisible();
    expect(await root.locator(".preview-component").count()).toBeGreaterThanOrEqual(
      system.components.length,
    );
  });
}

test("a component the system lacks is named, not faked", async ({ page }) => {
  await page.goto(`${STUDIO}/preview?system=system-b&view=component:Table`);
  await expect(page.getByText("This package does not ship Table.")).toBeVisible();
  expect(await overflowing(page)).toEqual([]);
});
