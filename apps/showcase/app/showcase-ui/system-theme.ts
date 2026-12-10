import type * as React from "react";
import type { RegisteredSystem } from "../registry";

export type ThemeMode = "light" | "dark";
export type TokenRecord = Record<string, unknown>;

export function asRecord(value: unknown): TokenRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as TokenRecord) : {};
}

export function tokenAt(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => asRecord(current)[key], value);
}

export function tokenEntries(value: unknown, prefix = ""): Array<[string, string]> {
  return Object.entries(asRecord(value)).flatMap(([key, item]): Array<[string, string]> => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof item === "string" || typeof item === "number") return [[path, String(item)]];
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    return tokenEntries(item, path);
  });
}

export function hasDarkTheme(system: RegisteredSystem): boolean {
  return Object.keys(asRecord(tokenAt(system.tokens, "themes.dark.color"))).length > 0;
}

type ShowcaseStyle = React.CSSProperties & Record<`--showcase-${string}`, string>;

/**
 * Bridge package tokens to semantic roles used only by Showcase-owned chrome.
 *
 * Both palettes are emitted at once and the stylesheet resolves one from
 * `:root[data-prism-theme]`. That keeps the pre-paint theme decision authoritative
 * on the first frame instead of waiting for hydration, and it keeps the server
 * markup identical to the first client render.
 */
export function shellThemeStyle(system: RegisteredSystem): ShowcaseStyle {
  const read = (colors: TokenRecord, path: string, fallback: string) => {
    const value = tokenAt(colors, path);
    return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
  };
  const palette = (
    mode: ThemeMode,
    fallback: Record<
      "canvas" | "surface" | "surfaceSoft" | "ink" | "inkMuted" | "line" | "accent" | "accentSoft",
      string
    >,
  ): ShowcaseStyle => {
    const colors = asRecord(tokenAt(system.tokens, `themes.${mode}.color`));
    return {
      [`--showcase-${mode}-canvas`]: read(colors, "surface.canvas", fallback.canvas),
      [`--showcase-${mode}-surface`]: read(colors, "surface.raised", fallback.surface),
      [`--showcase-${mode}-surface-soft`]: read(colors, "surface.sunken", fallback.surfaceSoft),
      [`--showcase-${mode}-ink`]: read(colors, "text.primary", fallback.ink),
      [`--showcase-${mode}-ink-muted`]: read(colors, "text.muted", fallback.inkMuted),
      [`--showcase-${mode}-line`]: read(colors, "border.default", fallback.line),
      [`--showcase-${mode}-accent`]: read(colors, "action.primary", fallback.accent),
      [`--showcase-${mode}-accent-soft`]: read(colors, "action.secondary", fallback.accentSoft),
    };
  };
  const sans = tokenAt(system.tokens, "typography.family.sans");
  const mono = tokenAt(system.tokens, "typography.family.mono");
  const radius = (name: string, fallback: string) => {
    const value = tokenAt(system.tokens, `radius.${name}`);
    return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
  };
  return {
    ...palette("light", {
      canvas: "#f6f5f1",
      surface: "#ffffff",
      surfaceSoft: "#eeeee8",
      ink: "#252923",
      inkMuted: "#6d7169",
      line: "#d9ddd5",
      accent: "#496b5c",
      accentSoft: "#e4ebe5",
    }),
    ...palette("dark", {
      canvas: "#0f1210",
      surface: "#161a17",
      surfaceSoft: "#0a0c0b",
      ink: "#ece9df",
      inkMuted: "#8b8c80",
      line: "#282d28",
      accent: "#e7e4d9",
      accentSoft: "#1a241f",
    }),
    "--showcase-font": typeof sans === "string" ? sans : "system-ui, sans-serif",
    "--showcase-mono": typeof mono === "string" ? mono : "ui-monospace, monospace",
    "--showcase-radius-small": radius("sm", "6px"),
  };
}

export function isDeclared(system: RegisteredSystem, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(system.manifest.components, name);
}

export function runtimeComponent(system: RegisteredSystem, name: string): React.ElementType | null {
  const component = system.components[name as keyof typeof system.components];
  return isDeclared(system, name) && component != null ? (component as React.ElementType) : null;
}

/**
 * A compound component whose attached parts are named where they are used.
 *
 * Listing the parts keeps every one a declared, callable component instead of
 * an unchecked index lookup; a part the call site does not name is unavailable.
 */
export type CompoundComponent<Parts extends string = never> = React.ComponentType<
  Record<string, unknown>
> &
  Record<Parts, React.ElementType>;

export function withParts<const Parts extends string>(
  component: React.ElementType,
  ..._parts: [Parts, ...Parts[]]
): CompoundComponent<Parts> {
  return component as CompoundComponent<Parts>;
}
