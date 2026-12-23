import { expect, jest, test } from "@jest/globals";
import { act, fireEvent, screen, userEvent } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";

import {
  Checkbox,
  FormField,
  Input,
  NumberField,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Textarea,
} from "../src/index";
import { drag } from "./drag";
import { renderPrism, styleOf, tokens } from "./render";

test("a field gives its control a name, help, state, and error", async () => {
  await renderPrism(
    <FormField invalid required>
      <FormField.Label>Email</FormField.Label>
      <FormField.Control>
        <Input />
      </FormField.Control>
      <FormField.Description>We never share it</FormField.Description>
      <FormField.Error>Enter an email address</FormField.Error>
    </FormField>,
  );
  const input = screen.getByLabelText("Email", { exact: true });
  expect(input.props.accessibilityHint).toBe("Enter an email address. We never share it");
  expect(screen.getByText("Enter an email address").props.accessibilityLiveRegion).toBe("polite");
});

test("the error is shown and described only while the field is invalid", async () => {
  await renderPrism(
    <FormField>
      <FormField.Label>Email</FormField.Label>
      <FormField.Control>
        <Input />
      </FormField.Control>
      <FormField.Error>Enter an email address</FormField.Error>
    </FormField>,
  );
  expect(screen.queryByText("Enter an email address")).toBeNull();
  expect(screen.getByLabelText("Email", { exact: true }).props.accessibilityHint).toBeUndefined();
});

test("a disabled field disables its control", async () => {
  const onCheckedChange = jest.fn();
  await renderPrism(
    <FormField disabled>
      <FormField.Label>Reminders</FormField.Label>
      <FormField.Control>
        <Switch onCheckedChange={onCheckedChange} />
      </FormField.Control>
    </FormField>,
  );
  await userEvent.press(screen.getByRole("switch", { name: "Reminders", disabled: true }));
  expect(onCheckedChange).not.toHaveBeenCalled();
});

test("typing reports text, and a disabled input is not editable", async () => {
  const onChangeText = jest.fn();
  await renderPrism(
    <>
      <Input accessibilityLabel="Name" onChangeText={onChangeText} />
      <Input accessibilityLabel="Locked" disabled />
    </>,
  );
  await userEvent.type(screen.getByLabelText("Name"), "Mai");
  expect(onChangeText).toHaveBeenLastCalledWith("Mai");
  expect(screen.getByLabelText("Locked").props.editable).toBe(false);
});

test("a growing textarea has no fixed height", async () => {
  await renderPrism(
    <>
      <Textarea accessibilityLabel="Grows" autoResize />
      <Textarea accessibilityLabel="Scrolls" />
    </>,
  );
  expect(styleOf(screen.getByLabelText("Grows")).height).toBeUndefined();
  expect(screen.getByLabelText("Grows").props.scrollEnabled).toBe(false);
  expect(styleOf(screen.getByLabelText("Scrolls")).height).toBeGreaterThan(44);
});

test("a checkbox toggles, and an indeterminate one becomes checked", async () => {
  const onCheckedChange = jest.fn();
  await renderPrism(
    <>
      <Checkbox defaultChecked onCheckedChange={onCheckedChange}>
        Water plants
      </Checkbox>
      <Checkbox checked="indeterminate" onCheckedChange={onCheckedChange}>
        All chores
      </Checkbox>
    </>,
  );
  await userEvent.press(screen.getByRole("checkbox", { name: "Water plants", checked: true }));
  expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  await userEvent.press(screen.getByRole("checkbox", { name: "All chores", checked: "mixed" }));
  expect(onCheckedChange).toHaveBeenLastCalledWith(true);
});

test("a controlled switch waits for its owner", async () => {
  const onCheckedChange = jest.fn();
  await renderPrism(
    <Switch checked={false} onCheckedChange={onCheckedChange} accessibilityLabel="Reminders" />,
  );
  await userEvent.press(screen.getByRole("switch"));
  expect(onCheckedChange).toHaveBeenCalledWith(true);
  expect(screen.getByRole("switch", { checked: false })).toBeTruthy();
});

test("a radio group holds exactly one value and skips disabled items", async () => {
  await renderPrism(
    <RadioGroup defaultValue="day" accessibilityLabel="Range">
      <RadioGroup.Item value="day">Day</RadioGroup.Item>
      <RadioGroup.Item value="week">Week</RadioGroup.Item>
      <RadioGroup.Item value="year" disabled>
        Year
      </RadioGroup.Item>
    </RadioGroup>,
  );
  await userEvent.press(screen.getByRole("radio", { name: "Week" }));
  await userEvent.press(screen.getByRole("radio", { name: "Year" }));
  expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(1);
  expect(screen.getByRole("radio", { name: "Week", checked: true })).toBeTruthy();
});

test("a number field reports only numbers inside its bounds and clamps on blur", async () => {
  const onValueChange = jest.fn();
  await renderPrism(
    <NumberField accessibilityLabel="Goal" min={10} max={100} onValueChange={onValueChange} />,
  );
  const input = screen.getByLabelText("Goal");
  await fireEvent.changeText(input, "5");
  expect(onValueChange).not.toHaveBeenCalled();
  await fireEvent.changeText(input, "50");
  expect(onValueChange).toHaveBeenLastCalledWith(50);
  await fireEvent.changeText(input, "500");
  await fireEvent(input, "blur");
  expect(onValueChange).toHaveBeenLastCalledWith(100);
  expect(input.props.value).toBe("100");
  await fireEvent.changeText(input, "abc");
  await fireEvent(input, "blur");
  expect(onValueChange).toHaveBeenLastCalledWith(100);
  await fireEvent.changeText(input, "");
  expect(onValueChange).toHaveBeenLastCalledWith(null);
});

test("a number field accepts Persian digits and a decimal comma", async () => {
  const onValueChange = jest.fn();
  await renderPrism(
    <NumberField accessibilityLabel="Hours" step={0.5} onValueChange={onValueChange} />,
  );
  await fireEvent.changeText(screen.getByLabelText("Hours"), "۷٫۵");
  expect(onValueChange).toHaveBeenLastCalledWith(7.5);
  await fireEvent.changeText(screen.getByLabelText("Hours"), "2,5");
  expect(onValueChange).toHaveBeenLastCalledWith(2.5);
});

test("step buttons move on the grid and stop at the bounds", async () => {
  await renderPrism(
    <NumberField accessibilityLabel="Rate" defaultValue={0.2} min={0} max={0.3} step={0.1} />,
  );
  await userEvent.press(screen.getByRole("button", { name: "Increase" }));
  expect(screen.getByLabelText("Rate").props.value).toBe("0.3");
  expect(screen.getByRole("button", { name: "Increase", disabled: true })).toBeTruthy();
});

test("a slider answers screen-reader actions, clamps, and announces its text", async () => {
  const onValueChange = jest.fn();
  const onValueCommit = jest.fn();
  await renderPrism(
    <Slider
      accessibilityLabel="Energy"
      defaultValue={9}
      min={0}
      max={10}
      onValueChange={onValueChange}
      onValueCommit={onValueCommit}
      formatValue={(value) => `${value} of 10`}
    />,
  );
  const slider = screen.getByRole("adjustable", { name: "Energy" });
  // `fireEvent` treats an element that waits for a drag as disabled.
  const press = (actionName: string) =>
    act(async () => slider.props.onAccessibilityAction({ nativeEvent: { actionName } }));
  await press("increment");
  await press("increment");
  expect(onValueChange.mock.calls).toEqual([[10]]);
  expect(onValueCommit).toHaveBeenLastCalledWith(10);
  expect(slider.props.accessibilityValue).toMatchObject({ now: 10, text: "10 of 10" });
});

test.each([
  { direction: "ltr" as const, expected: 25 },
  { direction: "rtl" as const, expected: 75 },
])(
  "a tap on the $direction track moves the thumb to $expected",
  async ({ direction, expected }) => {
    const onValueChange = jest.fn();
    await renderPrism(<Slider accessibilityLabel="Energy" onValueChange={onValueChange} />, {
      direction,
    });
    const track = screen.getByTestId("slider-track");
    await fireEvent(track, "layout", { nativeEvent: { layout: { width: 200 } } });
    await fireEvent.press(track, { nativeEvent: { locationX: 50 } });
    expect(onValueChange).toHaveBeenLastCalledWith(expected);
  },
);

test.each([
  { direction: "ltr" as const, dx: 100, dy: 0, expected: 100 },
  { direction: "rtl" as const, dx: 100, dy: 0, expected: 0 },
  { direction: "ltr" as const, dx: 20, dy: 100, expected: undefined },
])(
  "in $direction a finger that moves by $dx, $dy gives $expected",
  async ({ direction, dx, dy, expected }) => {
    const onValueChange = jest.fn();
    await renderPrism(
      <Slider accessibilityLabel="Energy" defaultValue={50} onValueChange={onValueChange} />,
      { direction },
    );
    const track = screen.getByTestId("slider-track");
    await fireEvent(track, "layout", { nativeEvent: { layout: { width: 200 } } });
    await drag(screen.getByRole("adjustable"), { dx, dy });
    if (expected === undefined) expect(onValueChange).not.toHaveBeenCalled();
    else expect(onValueChange).toHaveBeenLastCalledWith(expected);
  },
);

function MoodSelect({ onValueChange }: { onValueChange?: (value: string) => void }) {
  return (
    <FormField>
      <FormField.Label>Mood</FormField.Label>
      <Select defaultValue="calm" placeholder="Choose" onValueChange={onValueChange}>
        <Select.Trigger />
        <Select.Content title="Choose a mood">
          <Select.Group>
            <Select.Label>Good</Select.Label>
            <Select.Item value="calm">Calm</Select.Item>
            <Select.Item value="glad">Glad</Select.Item>
          </Select.Group>
          <Select.Separator />
          <Select.Item value="none" disabled>
            Unavailable
          </Select.Item>
        </Select.Content>
      </Select>
    </FormField>
  );
}

test("a select shows the chosen text while closed and changes it in the sheet", async () => {
  jest.useFakeTimers();
  const onValueChange = jest.fn();
  await renderPrism(<MoodSelect onValueChange={onValueChange} />);
  const trigger = screen.getByRole("combobox", { name: "Mood", expanded: false });
  expect(trigger.props.accessibilityValue).toEqual({ text: "Calm" });
  expect(screen.queryAllByRole("radio")).toHaveLength(0);

  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  await user.press(trigger);
  expect(screen.getByRole("header", { name: "Choose a mood" })).toBeTruthy();
  await user.press(screen.getByRole("radio", { name: "Unavailable" }));
  expect(onValueChange).not.toHaveBeenCalled();
  await user.press(screen.getByRole("radio", { name: "Glad" }));
  expect(onValueChange).toHaveBeenCalledWith("glad");

  await act(async () => jest.advanceTimersByTime(1000));
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
  expect(screen.getByRole("combobox").props.accessibilityValue).toEqual({ text: "Glad" });
  jest.useRealTimers();
});

test("a control without a provider explains what is missing", async () => {
  const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
  await expect(renderPrism(<RadioGroup.Item value="x">x</RadioGroup.Item>)).rejects.toThrow(
    "RadioGroup.Item must be used inside RadioGroup.",
  );
  error.mockRestore();
});

test("an invalid control draws the danger color", async () => {
  function Form() {
    const [value, setValue] = useState("");
    return (
      <>
        <Input testID="email" accessibilityLabel="Email" invalid={!value} onChangeText={setValue} />
        <Text>{value}</Text>
      </>
    );
  }
  await renderPrism(<Form />);
  const shell = screen.getByLabelText("Email").parent;
  expect(styleOf(shell!).borderColor).toBe(tokens.themes.light.color.status.danger);
});
