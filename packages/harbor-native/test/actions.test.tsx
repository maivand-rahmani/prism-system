import { expect, jest, test } from "@jest/globals";
import { contrastRatio, parseColor } from "@prism-system/contract/tokens/color";
import { screen, userEvent } from "@testing-library/react-native";
import { Linking, Platform, Text as NativeText } from "react-native";

import { Badge, Button, Card, Heading, Link, Text } from "../src/index";
import { renderPrism, styleOf, tokens } from "./render";

test("a button is named by its text and reports a press", async () => {
  const onPress = jest.fn();
  await renderPrism(<Button onPress={onPress}>Save day</Button>);
  await userEvent.press(screen.getByRole("button", { name: "Save day" }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a loading button keeps its name, says it is busy, and ignores presses", async () => {
  const onPress = jest.fn();
  await renderPrism(
    <Button loading onPress={onPress}>
      Save day
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Save day", busy: true, disabled: true });
  await userEvent.press(button);
  expect(onPress).not.toHaveBeenCalled();
});

test("every button size reaches a 44 dp target", async () => {
  for (const size of ["sm", "md", "lg", "icon"] as const) {
    const view = await renderPrism(
      <Button size={size} accessibilityLabel="Target">
        x
      </Button>,
    );
    const button = screen.getByRole("button");
    const slop = Number(button.props.hitSlop ?? 0);
    expect(Number(styleOf(button).minHeight) + slop * 2).toBeGreaterThanOrEqual(44);
    await view.unmount();
  }
});

test("content inside a button follows its ink", async () => {
  await renderPrism(
    <Button variant="primary">
      <Text>Nested</Text>
    </Button>,
  );
  expect(styleOf(screen.getByText("Nested")).color).toBe(
    tokens.themes.light.color.action.primaryText,
  );
});

test("colors come from the active scheme", async () => {
  await renderPrism(<Button>Dark</Button>, { scheme: "dark" });
  expect(styleOf(screen.getByRole("button")).backgroundColor).toBe(
    tokens.themes.dark.color.action.primary,
  );
});

test("a changed token reaches the component without other edits", async () => {
  const changed = {
    ...tokens,
    themes: {
      ...tokens.themes,
      light: {
        color: {
          ...tokens.themes.light.color,
          action: { ...tokens.themes.light.color.action, primary: "#123456" },
        },
      },
    },
  };
  await renderPrism(<Button>Token</Button>, { tokens: changed });
  expect(styleOf(screen.getByRole("button")).backgroundColor).toBe("#123456");
});

test("only an interactive card is pressable", async () => {
  const onPress = jest.fn();
  await renderPrism(
    <>
      <Card variant="interactive" onPress={onPress}>
        <Card.Title>Open day</Card.Title>
      </Card>
      <Card>
        <NativeText>Plain</NativeText>
      </Card>
    </>,
  );
  expect(screen.getAllByRole("button")).toHaveLength(1);
  await userEvent.press(screen.getByRole("button"));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a heading has the header role and never disables text scaling", async () => {
  await renderPrism(<Heading level={2}>Tuesday</Heading>);
  const heading = screen.getByRole("header", { name: "Tuesday" });
  expect(heading.props.allowFontScaling).not.toBe(false);
  expect(styleOf(heading).height).toBeUndefined();
});

test("text uses its token family once the application registers it", async () => {
  const { family } = tokens.typography;
  const named = { ...family, sans: { names: ["Inter"], generic: "system" as const } };
  await renderPrism(<Text weight="semibold">Loaded</Text>, {
    tokens: { ...tokens, typography: { ...tokens.typography, family: named } },
    fonts: { Inter: { 400: "Inter_400Regular", 600: "Inter_600SemiBold" } },
  });
  expect(styleOf(screen.getByText("Loaded")).fontFamily).toBe("Inter_600SemiBold");
});

test("right-to-left text drops tracking and starts at the mirrored edge", async () => {
  await renderPrism(<Heading level={1}>امروز</Heading>, { direction: "rtl" });
  expect(styleOf(screen.getByRole("header"))).toMatchObject({
    letterSpacing: 0,
    textAlign: "start",
    writingDirection: "rtl",
  });
});

test("a tight heading on Android gets a line that holds its letters, in the same space", async () => {
  const heading = <Heading level={1}>Evening entry</Heading>;
  const { lineHeight: tight = 0 } = styleOf((await renderPrism(heading)).getByRole("header"));
  const os = jest.replaceProperty(Platform, "OS", "android");
  const {
    fontSize = 0,
    lineHeight = 0,
    marginTop,
    marginBottom,
  } = styleOf((await renderPrism(heading)).getByRole("header"));
  os.restore();
  expect(lineHeight).toBeGreaterThanOrEqual(fontSize * 1.36);
  expect(lineHeight + Number(marginTop) + Number(marginBottom)).toBeCloseTo(tight);
});

test("a link uses the application's router, or opens the address", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  const onNavigate = jest.fn();
  await renderPrism(
    <>
      <Link href="/days/today" onNavigate={onNavigate}>
        Today
      </Link>
      <Link href="https://example.com">Site</Link>
    </>,
  );
  await userEvent.press(screen.getByRole("link", { name: "Today" }));
  expect(onNavigate).toHaveBeenCalledWith("/days/today");
  expect(open).not.toHaveBeenCalled();
  await userEvent.press(screen.getByRole("link", { name: "Site" }));
  expect(open).toHaveBeenCalledWith("https://example.com");
});

const read = (color: unknown) => parseColor(String(color))!;
const BADGES = ["default", "secondary", "info", "success", "warning", "danger"] as const;

test.each(["light", "dark"] as const)("every filled badge is readable in %s", async (scheme) => {
  await renderPrism(
    <>
      {BADGES.map((variant) => (
        <Badge key={variant} variant={variant} testID={variant}>
          {`Text ${variant}`}
        </Badge>
      ))}
    </>,
    { scheme },
  );
  for (const variant of BADGES) {
    const { color } = styleOf(screen.getByText(`Text ${variant}`));
    const { backgroundColor } = styleOf(screen.getByTestId(variant));
    expect({
      variant,
      readable: contrastRatio(read(color), read(backgroundColor)) >= 4.5,
    }).toEqual({
      variant,
      readable: true,
    });
  }
});
