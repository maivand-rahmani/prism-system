import type { Locator, Page } from "@playwright/test";
import { expect, forSystems, openHarness, scenario, systems, test } from "./harness";

/**
 * Behavior promised by the contract types in `packages/core/src/contracts`,
 * checked against every system that declares the component.
 */

/** Tab from the focused item must leave the group, and Shift+Tab must return. */
async function expectSingleTabStop(page: Page, group: Locator) {
  const inside = () => group.evaluate((element) => element.contains(document.activeElement));
  expect(await inside(), "focus starts inside the group").toBe(true);
  await page.keyboard.press("Tab");
  expect(await inside(), "Tab leaves the group").toBe(false);
  await page.keyboard.press("Shift+Tab");
  expect(await inside(), "Shift+Tab returns to the group").toBe(true);
}

const focusIsInside = (locator: Locator) =>
  locator.evaluate((element) => element.contains(document.activeElement));

/** Text of every element referenced by an ARIA id-list attribute. */
const referencedText = (locator: Locator, attribute: string) =>
  locator.evaluate(
    (element, name) =>
      (element.getAttribute(name) ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? `MISSING:${id}`),
    attribute,
  );

test.describe("coverage", () => {
  for (const system of systems) {
    test(`${system.id} renders every declared component`, async ({ page }) => {
      const root = await openHarness(page, system, null);
      for (const name of system.components) {
        const specimen = root.locator(`[data-component="${name}"] [data-scenario="specimen"]`);
        expect(await specimen.locator("> *").count(), `${name} has no specimen`).toBeGreaterThan(0);
      }
    });
  }
});

forSystems("Button", (system) => {
  test("Enter and Space activate it", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Button"), "specimen");
    await root.getByRole("button", { name: "Save" }).focus();
    await page.keyboard.press("Enter");
    await expect(root.getByRole("button", { name: "Saved" })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(root.getByRole("button", { name: "Save", exact: true })).toBeFocused();
  });

  test("disabled leaves the tab order; loading keeps its name and reports busy", async ({
    page,
  }) => {
    const root = await openHarness(page, system, "Button");
    await expect(scenario(root, "disabled").getByRole("button")).toBeDisabled();
    const loading = scenario(root, "loading").getByRole("button", { name: "Save changes" });
    await expect(loading).toHaveAttribute("aria-busy", "true");
  });

  test("asChild keeps the link a link", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Button"), "as-link");
    await expect(root.getByRole("link", { name: "Open project" })).toHaveAttribute("href", /.+/);
    await expect(root.getByRole("button")).toHaveCount(0);
  });
});

forSystems("Checkbox", (system) => {
  test("Space toggles, mixed is announced, disabled stays put", async ({ page }) => {
    const root = await openHarness(page, system, "Checkbox");
    const checkbox = scenario(root, "unchecked").getByRole("checkbox");
    await checkbox.focus();
    await page.keyboard.press("Space");
    await expect(checkbox).toBeChecked();
    await expect(scenario(root, "mixed").getByRole("checkbox")).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
    await expect(scenario(root, "disabled").getByRole("checkbox")).toBeDisabled();
    await expect(scenario(root, "invalid").getByRole("checkbox")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});

forSystems("Switch", (system) => {
  test("Space toggles it and disabled stays put", async ({ page }) => {
    const root = await openHarness(page, system, "Switch");
    const control = scenario(root, "off").getByRole("switch");
    await control.focus();
    await page.keyboard.press("Space");
    await expect(control).toHaveAttribute("aria-checked", "true");
    await expect(scenario(root, "disabled").getByRole("switch")).toBeDisabled();
  });
});

forSystems("RadioGroup", (system) => {
  test("one tab stop; arrows select and skip the disabled item", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "RadioGroup"), "disabled-item");
    await root.getByRole("radio", { name: "Team" }).focus();
    await expectSingleTabStop(page, root.getByRole("radiogroup"));
    // Selection follows the arrow only while the key is down, as a person holds it.
    await page.keyboard.press("ArrowDown", { delay: 60 });
    await expect(root.getByRole("radio", { name: "Solo" })).toBeChecked();
    await page.keyboard.press("ArrowDown", { delay: 60 });
    await expect(root.getByRole("radio", { name: "Team" })).toBeChecked();
    await expect(root.getByRole("radio", { name: "Studio" })).not.toBeChecked();
  });
});

forSystems("Select", (system) => {
  test("keyboard opens, skips a disabled option, commits, and returns focus", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Select"), "placeholder");
    const trigger = root.getByRole("combobox");
    await expect(trigger).toContainText("Choose one");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option", { name: "One" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: "Three" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toContainText("Three");
  });

  test("Escape closes without a choice", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Select"), "placeholder");
    const trigger = root.getByRole("combobox");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toContainText("Choose one");
  });

  test("invalid and disabled reach the trigger", async ({ page }) => {
    const root = await openHarness(page, system, "Select");
    await expect(scenario(root, "invalid").getByRole("combobox")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(scenario(root, "disabled").getByRole("combobox")).toBeDisabled();
  });
});

forSystems("Tabs", (system) => {
  test("arrows, Home, and End move; the disabled tab is skipped", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Tabs"), "disabled-tab");
    await root.getByRole("tab", { name: "First" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(root.getByRole("tab", { name: "Third" })).toBeFocused();
    await expect(root.getByRole("tabpanel", { name: "Third" })).toHaveText("Third panel");
    await page.keyboard.press("Home");
    await expect(root.getByRole("tab", { name: "First" })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(root.getByRole("tab", { name: "Third" })).toBeFocused();
  });
});

async function expectTrapped(page: Page, surface: Locator) {
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press("Tab");
    expect(await focusIsInside(surface), `focus left the surface after ${step + 1} Tabs`).toBe(
      true,
    );
  }
}

forSystems("Dialog", (system) => {
  test("is named, traps focus, and gives it back on Escape", async ({ page }) => {
    const root = await openHarness(page, system, "Dialog");
    const trigger = root.getByRole("button", { name: "Open" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Quick preview" });
    await expect(dialog).toBeVisible();
    expect(await referencedText(dialog, "aria-describedby")).toEqual([
      "This is the package dialog.",
    ]);
    expect(await focusIsInside(dialog)).toBe(true);
    await expectTrapped(page, dialog);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

forSystems("AlertDialog", (system) => {
  test("ignores an outside click, starts on Cancel, and confirms", async ({ page }) => {
    const root = await openHarness(page, system, "AlertDialog");
    const trigger = root.getByRole("button", { name: "Review example" });
    await trigger.click();
    const dialog = page.getByRole("alertdialog", { name: "Confirm the example action?" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expectTrapped(page, dialog);
    await page.mouse.click(4, 4);
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Confirm example" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(root.getByRole("status")).toContainText("confirmed");
  });
});

forSystems("Popover", (system) => {
  test("moves focus in and returns it on Escape", async ({ page }) => {
    const root = await openHarness(page, system, "Popover");
    const trigger = root.getByRole("button", { name: "Open note" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const surface = page.getByRole("dialog", { name: "Planning note" });
    await expect(surface).toBeVisible();
    expect(await focusIsInside(surface)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(surface).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

forSystems("DropdownMenu", (system) => {
  test("opens on the first item, moves with arrows, and returns focus", async ({ page }) => {
    const root = await openHarness(page, system, "DropdownMenu");
    const trigger = root.getByRole("button", { name: "Actions" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

forSystems("Tooltip", (system) => {
  test("shows on focus, describes the trigger, and hides on Escape", async ({ page }) => {
    const root = await openHarness(page, system, "Tooltip");
    const trigger = root.getByRole("button", { name: "Point or focus" });
    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();
    await expect(page.getByRole("tooltip")).toHaveText("Helpful context");
    expect(await referencedText(trigger, "aria-describedby")).toEqual(["Helpful context"]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
  });
});

forSystems("Combobox", (system) => {
  test("query text never submits", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Combobox"), "required-form");
    await root.getByRole("combobox", { name: "Fruit" }).fill("apple");
    await root.getByRole("button", { name: "Submit fruit" }).press("Enter");
    await expect(root.getByText("Choose a fruit from the list.")).toBeVisible();
    await expect(root.getByTestId("combobox-form")).not.toHaveAttribute("data-submitted", /.*/);
  });

  test("a committed enabled option submits its value", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Combobox"), "required-form");
    const input = root.getByRole("combobox", { name: "Fruit" });
    await input.press("ArrowDown");
    await expect(input).toHaveAttribute("aria-expanded", "true");
    expect(await referencedText(input, "aria-activedescendant")).toEqual(["Apple"]);
    await input.press("ArrowDown");
    expect(await referencedText(input, "aria-activedescendant")).toEqual(["Cherry"]);
    await input.press("Enter");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("Cherry");
    await expect(root.locator('input[name="fruit"]')).toHaveValue("cherry");
    await root.getByRole("button", { name: "Submit fruit" }).click();
    await expect(root.getByTestId("combobox-form")).toHaveAttribute("data-submitted", "cherry");
  });

  test("a refused form submits after a real choice", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Combobox"), "required-form");
    const form = root.getByTestId("combobox-form");
    const input = root.getByRole("combobox", { name: "Fruit" });
    const submit = root.getByRole("button", { name: "Submit fruit" });
    await submit.click();
    await expect(input).toBeFocused();
    await input.press("ArrowDown");
    await input.press("Enter");
    await expect(input).toHaveValue("Apple");
    await form.evaluate((element) => {
      const log = (event: Event) => {
        element.dataset.events = `${element.dataset.events ?? ""} ${event.type}`;
      };
      for (const type of ["mousedown", "mouseup", "click", "invalid", "submit"]) {
        element.addEventListener(type, log, true);
      }
    });
    await submit.click();
    await expect(form).toHaveAttribute("data-events", " mousedown mouseup click submit");
    await expect(form).toHaveAttribute("data-submitted", "apple");
  });

  test("Escape closes and keeps the typed query", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Combobox"), "required-form");
    const input = root.getByRole("combobox", { name: "Fruit" });
    await input.fill("ch");
    await input.press("ArrowDown");
    await input.press("Escape");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(input).toHaveValue("ch");
  });
});

forSystems("FormField", (system) => {
  test("connects label, help, error, and state to the control", async ({ page }) => {
    const root = await openHarness(page, system, "FormField");
    const control = scenario(root, "described-error").getByLabel("Work email");
    await expect(control).toHaveAttribute("aria-invalid", "true");
    await expect(control).toHaveAttribute("aria-required", "true");
    const described = await referencedText(control, "aria-describedby");
    expect(described.join(" ")).toContain("Used for sign-in only.");
    expect(described.join(" ")).toContain("Enter a full address.");
    await expect(scenario(root, "disabled").getByLabel("Workspace id")).toBeDisabled();
  });
});

for (const name of ["Input", "Textarea", "DatePicker", "NumberField", "Slider", "FileUpload"]) {
  forSystems(name, (system) => {
    test("invalid sets aria-invalid and disabled disables", async ({ page }) => {
      const root = await openHarness(page, system, name);
      const field = (id: string) => scenario(root, id).locator("input,textarea").first();
      await expect(field("invalid")).toHaveAttribute("aria-invalid", "true");
      await expect(field("disabled")).toBeDisabled();
    });
  });
}

forSystems("Slider", (system) => {
  test("arrow keys change the value by one step", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Slider"), "specimen");
    const slider = root.getByRole("slider", { name: "Alert threshold" });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("70");
    await expect(root.getByText("70%")).toBeVisible();
  });
});

forSystems("Accordion", (system) => {
  test("Enter toggles and arrows skip the disabled header", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Accordion"), "three-items");
    const alpha = root.getByRole("button", { name: "Alpha" });
    await alpha.focus();
    await page.keyboard.press("Enter");
    await expect(alpha).toHaveAttribute("aria-expanded", "true");
    await expect(root.getByText("Alpha details")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(root.getByRole("button", { name: "Gamma" })).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(alpha).toHaveAttribute("aria-expanded", "false");
    await expect(root.getByText("Alpha details")).toBeHidden();
  });
});

forSystems("ToggleGroup", (system) => {
  test("is one tab stop and arrows move inside it", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "ToggleGroup"), "specimen");
    await root.getByText("Day").focus();
    await expectSingleTabStop(page, root.getByLabel("Planning view"));
    await page.keyboard.press("ArrowRight");
    await expect(root.getByText("Week")).toBeFocused();
  });
});

forSystems("Toolbar", (system) => {
  test("is one tab stop across buttons and toggles", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "Toolbar"), "specimen");
    await root.getByRole("button", { name: "Bold" }).focus();
    await expectSingleTabStop(page, root.getByRole("toolbar"));
    await page.keyboard.press("Enter");
    await expect(root.getByRole("status")).toHaveText("Bold formatting on");
    await page.keyboard.press("ArrowRight");
    await expect(root.getByText("Left")).toBeFocused();
  });
});

forSystems("TagGroup", (system) => {
  test("Delete removes a tag and focus moves to the next removable one", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "TagGroup"), "specimen");
    await root.getByRole("button", { name: /Deep focus/ }).focus();
    await page.keyboard.press("Delete");
    await expect(root.getByRole("status")).toHaveText("2 intentions remaining");
    await expect(root.getByRole("button", { name: /Time outdoors/ })).toBeFocused();
    await page.keyboard.press("Delete");
    await expect(root.getByRole("status")).toHaveText("1 intentions remaining");
    await expect(root.getByRole("group")).toBeFocused();
    await expect(root.getByRole("button", { disabled: false })).toHaveCount(0);
  });
});

forSystems("TreeView", (system) => {
  test("follows the tree keyboard contract", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "TreeView"), "specimen");
    const item = (name: string) => root.locator('[role="treeitem"]', { hasText: name }).last();
    const week = root.locator('[role="treeitem"][aria-expanded]');
    await week.focus();
    await expectSingleTabStop(page, root.getByRole("tree"));
    await page.keyboard.press("ArrowRight");
    await expect(item("Monday")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(item("Monday")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(item("Later")).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowLeft");
    await expect(week).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowDown");
    await expect(item("Later")).toBeFocused();
  });
});

forSystems("SearchField", (system) => {
  test("clearing empties the field, hides the button, and returns focus", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "SearchField"), "specimen");
    const input = root.getByRole("searchbox", { name: "Find a note" });
    await root.getByRole("button").click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(root.getByRole("button")).toHaveCount(0);
  });
});

forSystems("RangeSlider", (system) => {
  test("the start thumb cannot pass the end thumb", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "RangeSlider"), "specimen");
    const start = root.getByRole("slider", { name: "Start hour" });
    await start.focus();
    for (let step = 0; step < 6; step += 1) await page.keyboard.press("ArrowRight");
    await expect(start).toHaveValue("5");
    await expect(root.getByRole("slider", { name: "End hour" })).toHaveValue("5");
  });
});

forSystems("CheckboxGroup", (system) => {
  test("required blocks until one enabled box is checked", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "CheckboxGroup"), "error");
    const mail = root.getByRole("checkbox", { name: "Mail" });
    const valid = () => mail.evaluate((node) => (node as HTMLInputElement).checkValidity());
    expect(await valid()).toBe(false);
    expect((await referencedText(mail, "aria-describedby")).join(" ")).toContain("Daily summary");
    await mail.press("Space");
    expect(await valid()).toBe(true);
  });
});

forSystems("FileDropzone", (system) => {
  test("accepts a matching file and announces a rejected one", async ({ page }) => {
    const root = scenario(await openHarness(page, system, "FileDropzone"), "specimen");
    const input = root.locator('input[type="file"]');
    const file = (name: string, mimeType: string) => ({ name, mimeType, buffer: Buffer.from("x") });
    await input.setInputFiles(file("plan.txt", "text/plain"));
    await expect(root.getByRole("status")).toContainText("plan.txt");
    await input.setInputFiles(file("photo.png", "image/png"));
    await expect(root.getByRole("alert")).toBeVisible();
    await expect(root.getByText(/Selected:.*photo\.png/)).toHaveCount(0);
  });
});

forSystems("Toast", (system) => {
  test("never steals focus and its close button dismisses it", async ({ page }) => {
    const root = await openHarness(page, system, "Toast");
    const show = scenario(root, "timed").getByRole("button", { name: "Show timed toast" });
    await show.press("Enter");
    const toast = page.getByTestId("timed-toast");
    await expect(toast).toBeVisible();
    await expect(show).toBeFocused();
    await toast.getByRole("button", { name: "Close timed notification" }).click();
    await expect(toast).toHaveCount(0);
  });

  test("the timer waits while the pointer rests on it", async ({ page }) => {
    const root = await openHarness(page, system, "Toast");
    await scenario(root, "timed").getByRole("button", { name: "Show timed toast" }).click();
    const toast = page.getByTestId("timed-toast");
    await toast.hover();
    await page.waitForTimeout(1_800);
    await expect(toast).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(toast).toHaveCount(0, { timeout: 3_000 });
  });
});
