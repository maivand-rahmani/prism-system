import type { CONTRACT_VERSION } from "@prism-system/contract";
import type { NativeTokens } from "@prism-system/contract/tokens";

import type { NativeDesignSystemComponents } from "./components.js";

/**
 * A native design system as consumed by an application or the native gallery.
 *
 * It mirrors the web `DesignSystem` object with two differences: `platform` is
 * explicit, and tokens travel with the system because a native app has no
 * stylesheet to load them from.
 */
export interface NativeDesignSystem<
  TComponents extends NativeDesignSystemComponents = NativeDesignSystemComponents,
> {
  platform: "native";
  /** Id shared with the web package, e.g. `"system-plr"`. */
  system: string;
  name: string;
  packageName: string;
  version: string;
  contractVersion: typeof CONTRACT_VERSION;
  tokens: NativeTokens;
  /** Only components that really work. */
  components: TComponents;
}

/** Identity helper that checks the shape and keeps the literal component map. */
export function defineNativeDesignSystem<const T extends NativeDesignSystem>(system: T): T {
  return system;
}
