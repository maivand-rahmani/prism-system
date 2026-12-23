import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { act, fireEvent, screen, userEvent } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { Button, Dialog, Tabs, Toast } from "../src/index";
import { drag } from "./drag";
import { renderPrism, styleOf, tokens } from "./render";

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

const settle = (milliseconds = 1000) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(milliseconds);
  });
const user = () => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

function DeleteDialog(props: { dismissable?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { dismissable, onOpenChange } = props;
  return (
    <Dialog onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <Button variant="destructive">Delete day</Button>
      </Dialog.Trigger>
      <Dialog.Content dismissable={dismissable}>
        <Dialog.Header>
          <Dialog.Title>Delete this day?</Dialog.Title>
          <Dialog.Description>Entries cannot be restored.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close>Keep</Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

test("a dialog opens from its trigger, closes from its control, and unmounts", async () => {
  const onOpenChange = jest.fn();
  await renderPrism(<DeleteDialog onOpenChange={onOpenChange} />);
  expect(screen.queryByRole("header")).toBeNull();
  await user().press(screen.getByRole("button", { name: "Delete day", expanded: false }));
  expect(screen.getByRole("header", { name: "Delete this day?" })).toBeTruthy();
  await user().press(screen.getByRole("button", { name: "Keep" }));
  await settle();
  expect(screen.queryByRole("header")).toBeNull();
  expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
});

test("a trigger drawn by the application keeps its own look", async () => {
  await renderPrism(<DeleteDialog />);
  const { backgroundColor } = styleOf(screen.getByRole("button", { name: "Delete day" }));
  expect(backgroundColor).toBe(tokens.themes.light.color.status.danger);
});

test("hardware back closes a dialog that ignores outside presses", async () => {
  await renderPrism(<DeleteDialog dismissable={false} />);
  await user().press(screen.getByRole("button", { name: "Delete day" }));
  const backdrop = screen.getByTestId("overlay-backdrop", { includeHiddenElements: true });
  await fireEvent.press(backdrop);
  await settle();
  expect(screen.getByRole("header")).toBeTruthy();
  await fireEvent(screen.getByTestId("overlay"), "requestClose");
  await settle();
  expect(screen.queryByRole("header")).toBeNull();
});

test.each([
  { dy: 200, dismissable: true, closed: true },
  { dy: 20, dismissable: true, closed: false },
  { dy: 200, dismissable: false, closed: false },
])(
  "dragging a sheet by $dy, dismissable $dismissable, closes it: $closed",
  async ({ dy, dismissable, closed }) => {
    const onOpenChange = jest.fn();
    await renderPrism(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <Dialog.Content presentation="sheet" dismissable={dismissable}>
          <Dialog.Title>Rename habit</Dialog.Title>
        </Dialog.Content>
      </Dialog>,
    );
    const handle = screen.getByTestId("overlay-handle");
    await fireEvent(handle.parent!, "layout", { nativeEvent: { layout: { height: 300 } } });
    await drag(handle, { dy, claimed: true });
    await settle();
    expect(onOpenChange.mock.calls).toEqual(closed ? [[false]] : []);
  },
);

test("tabs mount only the selected panel", async () => {
  const onValueChange = jest.fn();
  await renderPrism(
    <Tabs defaultValue="day" onValueChange={onValueChange}>
      <Tabs.List>
        <Tabs.Trigger value="day">Day</Tabs.Trigger>
        <Tabs.Trigger value="week">Week</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="day">
        <Text>Day panel</Text>
      </Tabs.Content>
      <Tabs.Content value="week">
        <Text>Week panel</Text>
      </Tabs.Content>
    </Tabs>,
  );
  await user().press(screen.getByRole("tab", { name: "Week", selected: false }));
  expect(onValueChange).toHaveBeenCalledWith("week");
  expect(screen.getByText("Week panel")).toBeTruthy();
  expect(screen.queryByText("Day panel")).toBeNull();
});

test("a toast is announced, stays above the home indicator, and leaves by itself", async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
    .mockImplementation(() => undefined);
  const onOpenChange = jest.fn();
  await renderPrism(
    <Toast.Provider duration={3000}>
      <Toast.Viewport testID="viewport">
        <Toast onOpenChange={onOpenChange}>
          <Toast.Title>Day saved</Toast.Title>
        </Toast>
      </Toast.Viewport>
    </Toast.Provider>,
  );
  expect(announce).toHaveBeenCalledWith("Day saved", { queue: true });
  expect(styleOf(screen.getByTestId("viewport")).paddingBottom).toBe(34);
  await settle(2900);
  expect(screen.getByText("Day saved")).toBeTruthy();
  await settle(1000);
  expect(onOpenChange).toHaveBeenCalledWith(false);
  await settle();
  expect(screen.queryByText("Day saved")).toBeNull();
});

test("a toast without a duration waits for its action", async () => {
  const undo = jest.fn();
  await renderPrism(
    <Toast.Viewport>
      <Toast duration={null}>
        <Toast.Title>Day deleted</Toast.Title>
        <Toast.Action onPress={undo}>Undo</Toast.Action>
        <Toast.Close accessibilityLabel="Dismiss" />
      </Toast>
    </Toast.Viewport>,
  );
  await settle(60_000);
  expect(screen.getByRole("button", { name: "Dismiss" })).toBeTruthy();
  await user().press(screen.getByRole("button", { name: "Undo" }));
  await settle();
  expect(undo).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Day deleted")).toBeNull();
});
