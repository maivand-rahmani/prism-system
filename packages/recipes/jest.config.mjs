/** The native recipes on React Native's own JavaScript, with native modules mocked. */
export default {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/**/*.native.test.tsx"],
  setupFilesAfterEnv: ["<rootDir>/test/native-setup.ts"],
  moduleNameMapper: {
    // The same replacement as after copying: one placeholder, one real system.
    "^prism:system$": "@prism-system/ui-system-plr-native",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:\\.pnpm/|(?:jest-)?react-native|@react-native|@prism-system))",
  ],
};
