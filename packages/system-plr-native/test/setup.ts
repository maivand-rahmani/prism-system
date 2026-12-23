import { jest } from "@jest/globals";

// The provider's own mock reports fixed insets, so safe-area padding is testable.
jest.mock("react-native-safe-area-context", () => {
  const actual = jest.requireActual<object>("react-native-safe-area-context");
  return {
    ...actual,
    useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
  };
});
