import { defineNativeDesignSystem } from "@prism-system/native-core";

import * as components from "./components/index.js";
import { systemPlrNativeTokens } from "./tokens/index.js";
import { VERSION } from "./version.js";

/** The native package's identity, tokens, and every component that really works. */
export const DesignSystem = defineNativeDesignSystem({
  platform: "native",
  system: "system-plr",
  name: "Plan Like Rahmani",
  packageName: "@prism-system/ui-system-plr-native",
  version: VERSION,
  contractVersion: 4,
  tokens: systemPlrNativeTokens,
  components,
});
