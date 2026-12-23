import { expect, jest, test } from "@jest/globals";
import { PrismProvider } from "@prism-system/native-core";
import { systemPlrNativeTokens as tokens } from "@prism-system/ui-system-plr-native/tokens";
import { render, screen, userEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { WeekStreak } from "../src/week-streak/week-streak";
import { EXAMPLE_WEEK } from "../src/week-streak/week-streak.example-data";

const show = (element: React.ReactElement, scheme: "light" | "dark" = "light") =>
  render(
    <PrismProvider tokens={tokens} scheme={scheme}>
      {element}
    </PrismProvider>,
  );

test("the week is a named list and every day is read with its status", async () => {
  await show(<WeekStreak label="Reading" days={EXAMPLE_WEEK} />);
  expect(screen.getByLabelText("Reading").props.role).toBe("list");
  expect(screen.getByLabelText("Wednesday, missed")).toBeTruthy();
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("a pressable day reports itself and is large enough to touch", async () => {
  const onDaySelect = jest.fn();
  await show(<WeekStreak label="Reading" days={EXAMPLE_WEEK} onDaySelect={onDaySelect} />);
  const day = screen.getByRole("button", { name: "Tuesday, done" });
  expect(StyleSheet.flatten(day.props.style).minHeight).toBeGreaterThanOrEqual(44);
  await userEvent.press(day);
  expect(onDaySelect).toHaveBeenCalledWith(EXAMPLE_WEEK[1]);
});

test("the surface follows the active theme", async () => {
  await show(<WeekStreak label="Reading" days={EXAMPLE_WEEK} variant="card" />, "dark");
  expect(StyleSheet.flatten(screen.getByLabelText("Reading").props.style).backgroundColor).toBe(
    tokens.themes.dark.color.surface.raised,
  );
});
