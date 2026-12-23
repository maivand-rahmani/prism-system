/** Token types shared by the generator, Studio, the CLI, and both platforms. */

/** One problem found in a token source or a platform conversion. */
export interface TokenIssue {
  /** Dot path of the token, or `""` for the document itself. */
  path: string;
  /** Actionable message. It already names the path. */
  message: string;
}

/** The semantic color tree every theme declares. */
export interface ThemeColors {
  text: Record<"primary" | "secondary" | "muted" | "inverse", string>;
  surface: Record<"canvas" | "raised" | "sunken" | "inverse", string>;
  border: Record<"default" | "strong" | "focus", string>;
  action: Record<
    "primary" | "primaryHover" | "primaryText" | "secondary" | "secondaryHover" | "secondaryText",
    string
  >;
  status: Record<"info" | "success" | "warning" | "danger", string>;
  /** Optional categorical accents; present in both themes or in neither. */
  accent?: Record<string, string>;
}

export type TextSizeName = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
export type FontWeightName = "light" | "normal" | "medium" | "semibold" | "bold";
export type LineHeightName = "tight" | "normal" | "relaxed";
export type LetterSpacingName = "tight" | "normal" | "wide";
export type SpacingStep = "0" | "1" | "2" | "3" | "4" | "6" | "8" | "12" | "16" | "24";
export type SpacingRole = "inline" | "inset" | "stack" | "section";
export type ContainerName = "narrow" | "content" | "wide" | "full";
export type BreakpointName = "sm" | "md" | "lg" | "xl";
export type LayerName = "base" | "dropdown" | "sticky" | "overlay" | "modal" | "toast" | "tooltip";
export type RadiusName = "none" | "sm" | "md" | "lg" | "full";
export type ShadowName = "sm" | "md" | "lg" | "focus";
export type DurationName = "fast" | "normal" | "slow" | "reduced";
export type EasingName = "standard" | "entrance" | "exit";

/** A token tree in which every `$ref` is resolved. Values are CSS literals. */
export interface ResolvedTokens {
  themes: Record<"light" | "dark", { color: ThemeColors }>;
  typography: {
    family: { sans: string; mono: string; display?: string; handwriting?: string };
    size: Record<TextSizeName, string>;
    weight: Record<FontWeightName, number>;
    lineHeight: Record<LineHeightName, number | string>;
    letterSpacing: Record<LetterSpacingName, string>;
  };
  spacing: { scale: Record<SpacingStep, string>; semantic: Record<SpacingRole, string> };
  containers: Record<ContainerName, string>;
  breakpoints: Record<BreakpointName, string>;
  layers: Record<LayerName, number>;
  radius: Record<RadiusName, string>;
  shadow: Record<ShadowName, string>;
  motion: {
    duration: Record<DurationName, string>;
    easing: Record<EasingName, string> & { spring?: string };
  };
}

/** Generic font class used when no named family is registered by the app. */
export type NativeGenericFont = "system" | "serif" | "monospace" | "cursive";

export interface NativeFontFamily {
  /** Concrete families in preference order. The app must bundle and register them. */
  readonly names: readonly string[];
  /** Fallback class when none of `names` is registered. */
  readonly generic: NativeGenericFont;
}

/** `ratio` multiplies the font size; `dp` is absolute. */
export interface NativeLineHeight {
  readonly unit: "ratio" | "dp";
  readonly value: number;
}

/** `em` multiplies the font size; `dp` is absolute. */
export interface NativeLetterSpacing {
  readonly unit: "em" | "dp";
  readonly value: number;
}

/** One shadow layer in React Native's `boxShadow` object form. */
export interface NativeShadowLayer {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blurRadius: number;
  readonly spreadDistance: number;
  readonly color: string;
  readonly inset?: boolean;
}

/** Control points for React Native's `Easing.bezier`. */
export type NativeEasing = readonly [x1: number, y1: number, x2: number, y2: number];

type ReadonlyThemeColors = {
  readonly [Group in keyof ThemeColors]: Readonly<NonNullable<ThemeColors[Group]>>;
};

/**
 * The native form of the same token tree. Every path matches the web tree, so
 * `spacing.scale.4` names one decision on both platforms; only the value's
 * representation differs. Lengths are density-independent pixels, durations
 * are milliseconds, and colors are strings React Native parses.
 */
export interface NativeTokens {
  readonly themes: Readonly<Record<"light" | "dark", { readonly color: ReadonlyThemeColors }>>;
  readonly typography: {
    readonly family: {
      readonly sans: NativeFontFamily;
      readonly mono: NativeFontFamily;
      readonly display?: NativeFontFamily;
      readonly handwriting?: NativeFontFamily;
    };
    readonly size: Readonly<Record<TextSizeName, number>>;
    /** Quantized to the hundreds React Native accepts. */
    readonly weight: Readonly<Record<FontWeightName, number>>;
    readonly lineHeight: Readonly<Record<LineHeightName, NativeLineHeight>>;
    readonly letterSpacing: Readonly<Record<LetterSpacingName, NativeLetterSpacing>>;
  };
  readonly spacing: {
    readonly scale: Readonly<Record<SpacingStep, number>>;
    readonly semantic: Readonly<Record<SpacingRole, number>>;
  };
  readonly containers: Readonly<Record<ContainerName, number | `${number}%`>>;
  readonly breakpoints: Readonly<Record<BreakpointName, number>>;
  readonly layers: Readonly<Record<LayerName, number>>;
  readonly radius: Readonly<Record<RadiusName, number>>;
  readonly shadow: Readonly<Record<ShadowName, readonly NativeShadowLayer[]>>;
  readonly motion: {
    readonly duration: Readonly<Record<DurationName, number>>;
    readonly easing: Readonly<Record<EasingName, NativeEasing>> & {
      readonly spring?: NativeEasing;
    };
  };
}
