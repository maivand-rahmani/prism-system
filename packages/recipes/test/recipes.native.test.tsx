import { expect, jest, test } from "@jest/globals";
import { PrismProvider } from "@prism-system/native-core";
import { systemPlrNativeTokens as tokens } from "@prism-system/ui-system-plr-native";
import { fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import recipeIndex from "../recipes.json";
import { ContactForm } from "../recipes/contact-form/native/contact-form";
import { Example as ContactFormExample } from "../recipes/contact-form/native/example";
import { Example as RecordListExample } from "../recipes/record-list/native/example";
import { Settings } from "../recipes/settings/native/settings";
import { Example as SettingsExample } from "../recipes/settings/native/example";

/**
 * Native recipes on React Native's own JavaScript. Nothing is drawn: how they look and what a
 * screen reader says on a phone is a separate check.
 */
const examples = {
  "contact-form": ContactFormExample,
  "record-list": RecordListExample,
  settings: SettingsExample,
};
const native = recipeIndex.recipes.filter(({ platforms }) => "native" in platforms);

const show = (
  element: React.ReactElement,
  {
    scheme = "light",
    direction = "ltr",
  }: { scheme?: "light" | "dark"; direction?: "ltr" | "rtl" } = {},
) =>
  render(
    <PrismProvider tokens={tokens} scheme={scheme} direction={direction}>
      {element}
    </PrismProvider>,
  );

test("every native recipe of the index has an example here", () => {
  expect(native.map(({ id }) => id).sort()).toEqual(Object.keys(examples).sort());
});

const cases = native.flatMap(({ id, states }) =>
  states.flatMap((state) => [
    { id, state, locale: "en" as const, scheme: "light" as const, direction: "ltr" as const },
    { id, state, locale: "fa" as const, scheme: "dark" as const, direction: "rtl" as const },
  ]),
);

test.each(cases)("$id · $state · $locale renders", async ({ id, state, locale, ...theme }) => {
  const Example = examples[id as keyof typeof examples];
  const errors = jest.spyOn(console, "error").mockImplementation(() => {});
  await show(<Example state={state as "default"} locale={locale} />, theme);
  expect(screen.getAllByRole("header").length).toBeGreaterThan(0);
  expect(errors.mock.calls).toEqual([]);
  errors.mockRestore();
});

test("the contact form explains its errors, keeps the text when sending fails, then sends", async () => {
  const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  const onSubmit = jest
    .fn<() => Promise<void>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue(undefined);
  await show(<ContactForm topics={[{ value: "idea", label: "An idea" }]} onSubmit={onSubmit} />);

  const send = () => userEvent.press(screen.getByRole("button", { name: "Send" }));
  await send();
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Email").props.accessibilityHint).toMatch(/Enter an address/);

  await fireEvent.changeText(screen.getByLabelText("Email"), "maya@example.com");
  await fireEvent.changeText(
    screen.getByLabelText("Message"),
    "Please add a yearly calendar view.",
  );
  await send();
  expect(screen.getByText("The message was not sent")).toBeTruthy();
  expect(screen.getByLabelText("Message").props.value).toMatch(/yearly calendar/);
  expect(announce).toHaveBeenLastCalledWith("The message was not sent");

  await send();
  expect(onSubmit).toHaveBeenLastCalledWith({
    email: "maya@example.com",
    topic: "idea",
    message: "Please add a yearly calendar view.",
  });
  expect(screen.getByText("The message is on its way")).toBeTruthy();
});

test("settings show the save bar only for changes and ask before discarding", async () => {
  const onSave = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  await show(
    <Settings
      source={{
        status: "ready",
        values: {
          name: "Maya",
          language: "en",
          weekStart: "monday",
          reminders: true,
          weeklyReport: false,
        },
      }}
      languages={[{ value: "en", label: "English" }]}
      weekStarts={[{ value: "monday", label: "Monday" }]}
      onSave={onSave}
      onRetry={() => {}}
    />,
  );
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();

  await userEvent.press(screen.getByRole("switch", { name: "Weekly report" }));
  await userEvent.press(screen.getByRole("button", { name: "Discard" }));
  expect(screen.getByText("Discard the changes?")).toBeTruthy();
  await userEvent.press(screen.getByRole("button", { name: "Keep editing" }));

  await userEvent.press(screen.getByRole("button", { name: "Save" }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ weeklyReport: true }));
  expect(screen.getByText("The settings are saved")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
});

test("the record list searches, explains no match, and undoes an archive", async () => {
  await show(<RecordListExample state="default" locale="en" />);
  expect(screen.getByText("3 projects")).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText("Search by name"), "nothing like this");
  await userEvent.press(screen.getByRole("button", { name: "Clear the search" }));
  expect(screen.getByText("3 projects")).toBeTruthy();

  await userEvent.press(screen.getByRole("button", { name: "Actions: Winter garden" }));
  await userEvent.press(screen.getByRole("button", { name: "Archive" }));
  expect(screen.getByText("“Winter garden” is archived")).toBeTruthy();
  expect(screen.queryByText("In progress")).toBeNull();
  await userEvent.press(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByText("In progress")).toBeTruthy();
});
