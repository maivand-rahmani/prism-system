import { defineNativeDesignSystem } from "@prism-system/native-core";

import * as components from "./components/index.js";
import { harborNativeTokens } from "./tokens/index.js";
import { VERSION } from "./version.js";

/** The native package's identity, tokens, and every component that really works. */
export const DesignSystem = defineNativeDesignSystem({
  platform: "native",
  system: "harbor",
  name: "Harbor",
  packageName: "@prism-system/ui-harbor-native",
  version: VERSION,
  contractVersion: 4,
  tokens: harborNativeTokens,
  components,
});
