/** Runs the components on React Native's own JavaScript, with native modules mocked. */
module.exports = {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  moduleNameMapper: {
    // The sources use the `.js` specifiers that the published ES modules need.
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:\\.pnpm/|(?:jest-)?react-native|@react-native|react-native-safe-area-context))",
  ],
};
