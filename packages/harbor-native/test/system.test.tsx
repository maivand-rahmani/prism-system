import { expect, test } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import { NATIVE_CORE_COMPONENTS } from "@prism-system/contract";
import { Text } from "react-native";

import manifest from "../design-system.json";
import {
  Alert,
  AspectRatio,
  Avatar,
  Center,
  Cluster,
  Container,
  DesignSystem,
  EmptyState,
  Progress,
  Section,
  Separator,
  Skeleton,
  Spinner,
  Stack,
} from "../src/index";
import { renderPrism, styleOf, tokens } from "./render";

const declared: Record<string, { members: string[] }> = manifest.components;
const real = DesignSystem.components as unknown as Record<string, object>;

test("the manifest, the runtime map, and the agreed base set name the same components", () => {
  expect(Object.keys(declared)).toEqual([...NATIVE_CORE_COMPONENTS]);
  expect(Object.keys(real).sort()).toEqual([...NATIVE_CORE_COMPONENTS].sort());
});

test.each(Object.keys(declared))("%s has exactly the parts it declares", (name) => {
  const parts = Object.keys(real[name]!).filter((key) => /^[A-Z]/.test(key));
  expect(parts.sort()).toEqual([...declared[name]!.members].sort());
});

test("progress announces a rounded share and has no value while unknown", async () => {
  const view = await renderPrism(<Progress accessibilityLabel="Upload" value={1} max={3} />);
  expect(screen.getByRole("progressbar").props.accessibilityValue).toEqual({
    min: 0,
    max: 100,
    now: 33,
  });
  await view.rerender(<Progress accessibilityLabel="Upload" />);
  expect(screen.getByRole("progressbar", { busy: true }).props.accessibilityValue).toBeUndefined();
});

test("a skeleton and a decorative separator are silent; a spinner is named", async () => {
  await renderPrism(
    <>
      <Skeleton testID="skeleton" />
      <Separator testID="separator" />
      <Spinner label="Loading days" />
    </>,
  );
  expect(screen.queryByTestId("skeleton")).toBeNull();
  expect(screen.queryByTestId("separator")).toBeNull();
  expect(screen.getByRole("progressbar", { name: "Loading days", busy: true })).toBeTruthy();
});

test("an alert interrupts only when asked to", async () => {
  await renderPrism(
    <>
      <Alert testID="polite">
        <Alert.Title>Synced</Alert.Title>
      </Alert>
      <Alert testID="assertive" role="alert" variant="danger">
        <Alert.Title>Not saved</Alert.Title>
      </Alert>
    </>,
  );
  expect(screen.getByTestId("polite").props.accessibilityLiveRegion).toBe("polite");
  expect(screen.getByTestId("assertive").props.accessibilityLiveRegion).toBe("assertive");
});

test("an avatar falls back when its image fails", async () => {
  await renderPrism(
    <Avatar>
      <Avatar.Image source={{ uri: "https://example.com/a.png" }} alt="Maya" />
      <Avatar.Fallback>M</Avatar.Fallback>
    </Avatar>,
  );
  await fireEvent(screen.getByLabelText("Maya"), "load", {});
  expect(screen.queryByText("M")).toBeNull();
  await fireEvent(screen.getByLabelText("Maya"), "error", {});
  expect(screen.queryByLabelText("Maya")).toBeNull();
  expect(screen.getByText("M")).toBeTruthy();
});

test("layout uses spacing tokens, mirrors, and accepts placement only", async () => {
  await renderPrism(
    <Container testID="container">
      <Stack direction="horizontal" wrap testID="stack" style={{ marginTop: 5 }}>
        <Text>a</Text>
      </Stack>
      <AspectRatio ratio={16 / 9} testID="ratio" />
      <Cluster testID="cluster" />
      <Center testID="center" />
    </Container>,
    { direction: "rtl" },
  );
  expect(styleOf(screen.getByTestId("container")).paddingLeft).toBe(tokens.spacing.semantic.inset);
  expect(styleOf(screen.getByTestId("stack"))).toMatchObject({
    direction: "rtl",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.semantic.inline,
    marginTop: 5,
  });
  expect(styleOf(screen.getByTestId("cluster")).flexWrap).toBe("wrap");
  expect(styleOf(screen.getByTestId("center")).maxWidth).toBe(tokens.containers.narrow);
  expect(styleOf(screen.getByTestId("ratio")).aspectRatio).toBeCloseTo(1.78, 2);
});

test("section and empty state expose their titles as headers", async () => {
  await renderPrism(
    <Section>
      <Section.Header>
        <Section.Title>This week</Section.Title>
      </Section.Header>
      <EmptyState>
        <EmptyState.Title>No days yet</EmptyState.Title>
      </EmptyState>
    </Section>,
  );
  expect(screen.getAllByRole("header")).toHaveLength(2);
});
