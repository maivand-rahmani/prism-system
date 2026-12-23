import type * as React from "react";

/** The eight color families a product may use to tell activities and categories apart. */
export const ACCENTS = ["forest", "sky", "clay", "honey", "plum", "teal", "rose", "slate"] as const;

export type Accent = (typeof ACCENTS)[number];

/** Families handed out by `accentFor`. Slate is left out: it reads as "no category". */
const HASHED_ACCENTS = ACCENTS.filter((accent) => accent !== "slate");

/** Picks a stable color family for a key, so the same activity keeps its color everywhere. */
export function accentFor(key: string): Accent {
  let hash = 7;
  for (const character of key) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  return HASHED_ACCENTS[hash % HASHED_ACCENTS.length] ?? "forest";
}

/** Exposes one accent to a component's CSS as `--accent`, `--accent-vivid`, and `--accent-soft`. */
export function accentVars(accent: Accent): React.CSSProperties {
  const token = `--maivand-plr-color-accent-${accent}`;
  return {
    "--accent": `var(${token})`,
    "--accent-vivid": `var(${token}-vivid)`,
    "--accent-soft": `var(${token}-soft)`,
  } as React.CSSProperties;
}

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
