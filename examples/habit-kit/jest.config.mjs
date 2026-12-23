/** The native half on React Native's own JavaScript, with native modules mocked. */
export default {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/**/*.native.test.tsx"],
  transformIgnorePatterns: ["node_modules/(?!(?:\\.pnpm/|(?:jest-)?react-native|@react-native))"],
};
