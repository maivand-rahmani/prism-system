import { expect, test } from "@jest/globals";
import { ICON_EXPORT_NAMES } from "@prism-system/contract";
import { screen } from "@testing-library/react-native";

import * as icons from "../src/icons/index";
import { Button } from "../src/index";
import { renderPrism, tokens } from "./render";

test("the entry publishes exactly the fifty canonical icons", () => {
  expect(Object.keys(icons).sort()).toEqual([...ICON_EXPORT_NAMES].sort());
});

test("an icon is silent until it has a name", async () => {
  await renderPrism(
    <>
      <icons.SearchIcon testID="silent" />
      <icons.WarningIcon label="Not saved" />
      <icons.WarningIcon label="Repeated" decorative />
    </>,
  );
  expect(screen.queryByTestId("silent")).toBeNull();
  expect(screen.getByRole("image", { name: "Not saved" })).toBeTruthy();
  expect(screen.queryByLabelText("Repeated")).toBeNull();
});

test("an icon takes the ink of its control", async () => {
  await renderPrism(<Button leftIcon={<icons.PlusIcon />}>Add</Button>);
  const ink = tokens.themes.light.color.action.primaryText;
  expect(JSON.stringify(screen.toJSON())).toContain(ink);
});
