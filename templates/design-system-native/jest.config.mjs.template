import preset from "@react-native/jest-preset/jest-preset.js";

/** Runs the components on React Native's own JavaScript, with native modules mocked. */
export default {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  // The first test of a file also compiles React Native, which a busy machine does slowly.
  testTimeout: 30_000,
  // The preset leaves `.mjs` alone; the icon library ships nothing else.
  transform: {
    ...preset.transform,
    "^.+\\.mjs$": "babel-jest",
  },
  moduleNameMapper: {
    // The sources use the `.js` specifiers that the published ES modules need.
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!(?:\\.pnpm/|(?:jest-)?react-native|@react-native|lucide-react-native))",
  ],
};
