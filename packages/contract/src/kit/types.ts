/** The shape of `prism.components.json`: components that a project adds to Prism. */
import type { ComponentName } from "../components.js";
import type { IconName } from "../icons.js";
import type { NativeVerification, Platform } from "../platforms.js";

/** One runnable example. Showcase, Studio, and the native gallery render it without props. */
export interface KitExample {
  id: string;
  title: string;
  /** Path of the example source, relative to the kit file. */
  module: string;
  export: string;
}

/** Visual effects of a component. A missing block means they are undeclared. */
export interface KitEffects {
  features: ("depth" | "motion" | "3d")[];
  rendering: "dom" | "webgl" | "mixed" | "native";
  reducedMotion: boolean;
  fallback?: "static" | "none";
}

/** One platform's implementation of an additional component. */
export interface KitTarget {
  /** Path of the implementation, relative to the kit file. */
  module: string;
  /** What product code writes after `from`, for example `@acme/kit` or `@/components/ring`. */
  import: string;
  examples: KitExample[];
  /** Contract components the source uses, in canonical order. */
  components: ComponentName[];
  /** Canonical icons the source uses, in canonical order. */
  icons: IconName[];
  /** Optional tokens the source needs, e.g. `color.accent.sky`. Guaranteed tokens are not listed. */
  tokens: string[];
  /** Packages the source needs besides React, the platform, and Prism. */
  dependencies: { name: string; range: string }[];
  tests: string[];
  /** Checks that really ran. */
  verified: (NativeVerification | "visual" | "a11y")[];
  effects?: KitEffects;
}

export interface KitComponent {
  /** Version of this component's own public API; increases with a breaking change. */
  apiVersion: number;
  /** `stable` needs tests and at least one recorded verification on every platform. */
  status: "experimental" | "stable";
  summary: string;
  /** Any lower-kebab category; the catalog groups by it. */
  category: string;
  variants: string[];
  sizes: string[];
  members: string[];
  /** What the component guarantees for keyboard, focus, and screen readers. */
  accessibility: string[];
  /** Path of the documentation, relative to the kit file. */
  docs: string;
  /** A platform is present only when a real implementation exists. */
  platforms: Partial<Record<Platform, KitTarget>>;
}

/** The additional components one project or package owns. */
export interface ComponentKit {
  $schema: string;
  schemaVersion: 1;
  contractVersion: number;
  /** Lower-kebab id, unique among the kits of one project. */
  id: string;
  name: string;
  components: Record<string, KitComponent>;
}

/** Reads a file relative to the kit file, or returns `null` when it does not exist. */
export type ReadKitFile = (path: string) => string | null;
