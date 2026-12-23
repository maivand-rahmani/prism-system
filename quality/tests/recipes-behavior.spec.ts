import { expect, test } from "./harness";
import { forRecipe, openRecipe } from "./recipe-harness";

/** What each recipe promises in `accessibility` and `states`, done by hand and keyboard. */

const PHONE = { width: 390, height: 844 };

forRecipe("contact-form", (system) => {
  test("checks on submit, then sends", async ({ page }) => {
    const root = await openRecipe(page, system, "contact-form");
    await root.getByRole("button", { name: "Send" }).click();
    const email = root.getByRole("textbox", { name: "Email" });
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription(/Enter an address/);
    await email.fill("maya@example.com");
    await root.getByRole("radio", { name: "An idea" }).click();
    await root.getByRole("textbox", { name: "Message" }).fill("Please add a yearly calendar view.");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const sent = root.getByRole("status").filter({ hasText: "The message is on its way" });
    await expect(sent).toBeFocused();
  });

  test("a server error keeps the text", async ({ page }) => {
    const root = await openRecipe(page, system, "contact-form", { state: "error" });
    await expect(root.getByRole("alert")).toContainText("The message was not sent");
    await expect(root.getByRole("textbox", { name: "Message" })).toHaveValue(/Monday twice/);
  });
});

forRecipe("step-form", (system) => {
  test("moves focus with the steps and keeps the answers", async ({ page }) => {
    const root = await openRecipe(page, system, "step-form");
    const next = root.getByRole("button", { name: "Next" });
    await next.click();
    const name = root.getByRole("textbox", { name: "Name of the goal" });
    await expect(name).toBeFocused();
    await name.fill("Read before bed");
    await name.press("Enter");

    await expect(root.getByRole("heading", { name: "How often and for how long?" })).toBeFocused();
    await expect(root.locator('[aria-current="step"]')).toContainText("Rhythm");
    const minutes = root.getByRole("spinbutton", { name: "Minutes each time" });
    await minutes.fill("3");
    await next.click();
    await expect(minutes).toBeFocused();
    await minutes.fill("25");
    await next.click();

    await expect(root.getByText("Every day · 25 minutes")).toBeVisible();
    await root.getByRole("button", { name: "Change: Name of the goal" }).click();
    await expect(name).toHaveValue("Read before bed");
    await next.click();
    await next.click();
    await root.getByRole("button", { name: "Create the goal" }).click();
    await expect(root.getByRole("status")).toContainText("The goal is ready");
  });
});

forRecipe("edit-conflict", (system) => {
  test("chooses field by field and saves", async ({ page }) => {
    const root = await openRecipe(page, system, "edit-conflict");
    const sleep = root.getByRole("radiogroup", { name: "Sleep" });
    await expect(sleep.getByRole("radio", { name: /^Yours/ })).toBeChecked();
    await sleep.getByRole("radio", { name: /^Yours/ }).focus();
    // Radix selects while the key is down, as a person holds it.
    await page.keyboard.down("ArrowDown");
    await expect(sleep.getByRole("radio", { name: /^Saved/ })).toBeChecked();
    await page.keyboard.up("ArrowDown");
    await root.getByRole("button", { name: "Save the chosen version" }).click();
    await expect(root.getByRole("status")).toContainText("The record is saved");
  });

  test("a failed load can be repeated", async ({ page }) => {
    const root = await openRecipe(page, system, "edit-conflict", { state: "error" });
    await root.getByRole("button", { name: "Try again" }).click();
    await expect(root.getByRole("radiogroup")).toHaveCount(2);
  });
});

forRecipe("settings", (system) => {
  test("shows the save bar only for changes and asks before discarding", async ({ page }) => {
    const root = await openRecipe(page, system, "settings");
    const save = root.getByRole("button", { name: "Save", exact: true });
    await expect(save).toHaveCount(0);
    const name = root.getByRole("textbox", { name: "Name" });
    await name.fill("Maya");
    await expect(root.getByText("You have unsaved changes")).toBeVisible();

    await root.getByRole("button", { name: "Discard" }).click();
    const dialog = page.getByRole("dialog", { name: "Discard the changes?" });
    await expect(dialog.getByRole("button", { name: "Keep editing" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(name).toHaveValue("Maya");
    await root.getByRole("button", { name: "Discard" }).click();
    await dialog.getByRole("button", { name: "Discard" }).click();
    await expect(name).toHaveValue("Maya Chen");
    await expect(save).toHaveCount(0);

    await root.getByRole("switch", { name: "Weekly report" }).click();
    await save.click();
    await expect(root.getByText("The settings are saved")).toBeVisible();
  });

  test("lists and choices follow a right-to-left page", async ({ page }) => {
    const root = await openRecipe(page, system, "settings", { locale: "fa" });
    await root.getByRole("combobox").first().click();
    await expect(page.getByRole("listbox")).toHaveAttribute("dir", "rtl");
    await page.keyboard.press("Escape");

    // In a right-to-left row the next choice is on the left.
    const choices = root.getByRole("radio");
    await choices.first().click();
    await expect(choices.first()).toBeFocused();
    await page.keyboard.down("ArrowLeft");
    await expect(choices.nth(1)).toBeChecked();
    await page.keyboard.up("ArrowLeft");
  });

  test("a failed load and a failed save lose nothing", async ({ page }) => {
    const root = await openRecipe(page, system, "settings", { state: "error" });
    await root.getByRole("button", { name: "Try again" }).click();
    const name = root.getByRole("textbox", { name: "Name" });
    await name.fill("Maya R.");
    const save = root.getByRole("button", { name: "Save", exact: true });
    await save.click();
    await expect(root.getByRole("alert")).toContainText("The changes were not saved");
    await expect(name).toHaveValue("Maya R.");
    await save.click();
    await expect(root.getByText("The settings are saved")).toBeVisible();
  });
});

forRecipe("stats-overview", (system) => {
  test("keeps the numbers while another period loads", async ({ page }) => {
    const root = await openRecipe(page, system, "stats-overview");
    await root.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "This month" }).click();
    await expect(root.getByRole("status")).toContainText("Loading the numbers");
    await expect(root.getByText("21 h 40 min")).toBeVisible();
    await expect(root.getByRole("status")).toHaveCount(0);
  });
});

forRecipe("sign-in", (system) => {
  test("a refused attempt keeps the email and moves focus to the message", async ({ page }) => {
    const root = await openRecipe(page, system, "sign-in");
    const email = root.getByRole("textbox", { name: "Email" });
    await email.fill("maya@example.com");
    const password = root.getByLabel("Password", { exact: true });
    await password.fill("not-a-real-one");
    await expect(password).toHaveAttribute("type", "password");
    await root.getByRole("switch", { name: "Show the password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await password.press("Enter");
    await expect(root.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
    await expect(root.getByRole("alert")).toBeFocused();
    await expect(email).toHaveValue("maya@example.com");
    await expect(root.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  });
});

forRecipe("password-reset", (system) => {
  test("answers without saying whether the account exists", async ({ page }) => {
    const root = await openRecipe(page, system, "password-reset");
    const email = root.getByRole("textbox", { name: "Email" });
    await email.fill("maya");
    await email.press("Enter");
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription(/Enter an address/);
    await email.fill("maya@example.com");
    await email.press("Enter");
    const answer = root.getByRole("status").filter({ hasText: "Check your mail" });
    await expect(answer).toBeFocused();
    await expect(answer).toContainText("If maya@example.com has an account");
  });
});

forRecipe("record-list", (system) => {
  test("searches, explains no match, and undoes an archive", async ({ page }) => {
    const root = await openRecipe(page, system, "record-list");
    const search = root.getByRole("searchbox", { name: "Search by name" });
    await search.fill("garden");
    await expect(root.getByRole("status").filter({ hasText: "1 project" })).toBeVisible();
    await search.fill("nothing like this");
    await root.getByRole("button", { name: "Clear the search" }).click();
    await expect(root.getByText("3 projects")).toBeVisible();

    await root.getByRole("button", { name: "Actions: Thesis, chapter two" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Archive" }).click();
    const card = root.getByRole("listitem").filter({ hasText: "Thesis, chapter two" }).first();
    await expect(card).toContainText("Archived");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(card).toContainText("In review");
    await expect(root.getByRole("heading", { level: 1 })).toBeFocused();
  });
});

forRecipe("data-table", (system) => {
  test("sorts, pages, and confirms a bulk delete", async ({ page }) => {
    const root = await openRecipe(page, system, "data-table");
    const rows = root.locator("tbody tr");
    const amount = root.getByRole("columnheader", { name: "Amount" });
    await amount.getByRole("button").click();
    await expect(amount).toHaveAttribute("aria-sort", "ascending");
    await expect(rows.first()).toContainText("Gift for Omar");
    await amount.getByRole("button").click();
    await expect(amount).toHaveAttribute("aria-sort", "descending");
    await expect(rows.first()).toContainText("Rent");

    await root.getByRole("link", { name: "Page 2" }).click();
    await expect(rows).toHaveCount(3);
    await root.getByRole("link", { name: "Page 1" }).click();

    await root.getByRole("checkbox", { name: "Select Rent" }).click();
    await root.getByRole("checkbox", { name: "Select Groceries" }).click();
    await expect(root.getByText("2 selected")).toBeVisible();
    await expect(root.getByRole("checkbox", { name: /Select every row/ })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
    await root.getByRole("button", { name: "Delete" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Delete 2 expenses?" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await dialog.getByRole("button", { name: "Delete" }).click();
    await expect(root.getByText("Rent", { exact: true })).toHaveCount(0);
  });

  test("the wide table scrolls inside its own region", async ({ page }) => {
    await page.setViewportSize(PHONE);
    const root = await openRecipe(page, system, "data-table");
    const region = root.getByRole("region", { name: "Expenses" });
    await region.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => region.evaluate((element) => Math.abs(element.scrollLeft)))
      .toBeGreaterThan(0);
  });
});

forRecipe("detail-page", (system) => {
  test("deleting starts from the safe answer", async ({ page }) => {
    const root = await openRecipe(page, system, "detail-page");
    const remove = root.getByRole("button", { name: "Delete" });
    await remove.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(remove).toBeFocused();
    await expect(root.getByRole("navigation", { name: "Path" })).toContainText("Library");
  });
});

forRecipe("sidebar-shell", (system) => {
  test("the first stop skips the navigation", async ({ page }) => {
    const root = await openRecipe(page, system, "sidebar-shell");
    await page.keyboard.press("Tab");
    const skip = root.getByRole("link", { name: "Skip to the content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await expect(root.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
    await root.getByRole("link", { name: "Goals" }).click();
    await expect(root.getByRole("link", { name: "Goals" })).toHaveAttribute("aria-current", "page");
  });

  test("the phone menu is a dialog that returns focus", async ({ page }) => {
    await page.setViewportSize(PHONE);
    const root = await openRecipe(page, system, "sidebar-shell");
    const menu = root.getByRole("button", { name: "Menu" });
    await menu.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("link", { name: "Reports" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await menu.click();
    await dialog.getByRole("link", { name: "Reports" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(root.getByRole("heading", { level: 1 })).toHaveText("Reports");
  });
});

forRecipe("top-bar-shell", (system) => {
  test("one bar at a time, and More opens the rest", async ({ page }) => {
    const root = await openRecipe(page, system, "top-bar-shell");
    await expect(root.getByRole("link", { name: "Week" })).toHaveCount(1);
    await page.setViewportSize(PHONE);
    await expect(root.getByRole("link", { name: "Week" })).toHaveCount(1);
    await root.getByRole("link", { name: "Week" }).click();
    await expect(root.getByRole("link", { name: "Week" })).toHaveAttribute("aria-current", "page");
    const more = root.getByRole("button", { name: "More" });
    expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await more.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Settings" }).press("Enter");
    await expect(root.getByRole("heading", { level: 1 })).toHaveText("Settings");
  });
});

forRecipe("message-page", (system) => {
  test("a failure that replaced content takes focus", async ({ page }) => {
    const root = await openRecipe(page, system, "message-page", { state: "error" });
    await expect(root.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(root.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});

forRecipe("article", (system) => {
  test("sections are regions with a machine-readable date", async ({ page }) => {
    const root = await openRecipe(page, system, "article");
    await expect(root.getByRole("region", { name: "Look back first" })).toBeVisible();
    await expect(root.locator("time")).toHaveAttribute("datetime", "2026-11-08");
  });
});

forRecipe("habit-week", (system) => {
  test("marks a day at once", async ({ page }) => {
    const root = await openRecipe(page, system, "habit-week");
    const reading = root.getByRole("region", { name: "Reading" });
    await expect(reading.getByText("3 of 6 days")).toBeVisible();
    await reading.getByRole("button", { name: "Wednesday, missed" }).click();
    await expect(reading.getByText("4 of 6 days")).toBeVisible();
  });

  test("a mark that was not saved goes back", async ({ page }) => {
    const root = await openRecipe(page, system, "habit-week", { state: "error" });
    await root.getByRole("button", { name: "Try again" }).click();
    const reading = root.getByRole("region", { name: "Reading" });
    await reading.getByRole("button", { name: "Wednesday, missed" }).click();
    await expect(root.getByRole("alert")).toContainText("The last mark was not saved");
    await expect(reading.getByRole("button", { name: "Wednesday, missed" })).toBeVisible();
  });
});
