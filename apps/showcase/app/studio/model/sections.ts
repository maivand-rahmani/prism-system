/** How the editor groups the canonical token shape. Order follows a design decision, not the file. */
import { ACCENT_HUES } from "@prism-system/contract/tokens";
import { formatColor, fromOklch } from "./color";
import { TOKEN_SPECS, valueAt, type TokenChange, type TokenDocument } from "./document";

export type SectionId =
  "color" | "typography" | "spacing" | "sizes" | "shape" | "elevation" | "motion" | "layers";

export type TokenGroup = {
  title: string;
  /** For colors: paths without the theme, one row per name. */
  prefix: string;
  /** An optional block that a system may leave out, and what adding it writes. */
  optional?: { hint: string; add: () => TokenChange[] };
};

export type Section = { id: SectionId; title: string; groups: TokenGroup[] };

const HUES: Record<(typeof ACCENT_HUES)[number], [hue: number, chroma: number]> = {
  forest: [148, 0.09],
  sky: [238, 0.09],
  clay: [45, 0.1],
  honey: [82, 0.1],
  plum: [325, 0.1],
  teal: [192, 0.08],
  rose: [12, 0.11],
  slate: [255, 0.025],
};

function defaultAccents(): TokenChange[] {
  const tones = {
    light: { "": [0.5, 1], Vivid: [0.62, 1.4], Soft: [0.93, 0.35] },
    dark: { "": [0.78, 1], Vivid: [0.7, 1.4], Soft: [0.3, 0.5] },
  } as const;
  return Object.entries(tones).flatMap(([theme, byTone]) =>
    ACCENT_HUES.flatMap((name) =>
      Object.entries(byTone).map(([tone, [l, strength]]) => ({
        path: `themes.${theme}.color.accent.${name}${tone}`,
        value: formatColor(fromOklch({ l, c: HUES[name][1] * strength, h: HUES[name][0], a: 1 })),
      })),
    ),
  );
}

export const SECTIONS: Section[] = [
  {
    id: "color",
    title: "Color",
    groups: [
      { title: "Text", prefix: "text." },
      { title: "Surface", prefix: "surface." },
      { title: "Border", prefix: "border." },
      { title: "Action", prefix: "action." },
      { title: "Status", prefix: "status." },
      {
        title: "Accent",
        prefix: "accent.",
        optional: {
          hint: "Eight hues for categories, each with a solid, vivid, and soft tone.",
          add: defaultAccents,
        },
      },
    ],
  },
  {
    id: "typography",
    title: "Typography",
    groups: [
      { title: "Family", prefix: "typography.family." },
      { title: "Size", prefix: "typography.size." },
      { title: "Weight", prefix: "typography.weight." },
      { title: "Line height", prefix: "typography.lineHeight." },
      { title: "Letter spacing", prefix: "typography.letterSpacing." },
    ],
  },
  {
    id: "spacing",
    title: "Spacing",
    groups: [
      { title: "Roles", prefix: "spacing.semantic." },
      { title: "Scale", prefix: "spacing.scale." },
    ],
  },
  {
    id: "sizes",
    title: "Sizes",
    groups: [
      { title: "Containers", prefix: "containers." },
      { title: "Breakpoints", prefix: "breakpoints." },
    ],
  },
  { id: "shape", title: "Radius", groups: [{ title: "Radius", prefix: "radius." }] },
  { id: "elevation", title: "Elevation", groups: [{ title: "Shadow", prefix: "shadow." }] },
  {
    id: "motion",
    title: "Motion",
    groups: [
      { title: "Duration", prefix: "motion.duration." },
      { title: "Easing", prefix: "motion.easing." },
    ],
  },
  { id: "layers", title: "Layers", groups: [{ title: "Stacking order", prefix: "layers." }] },
];

/** Defaults for single optional tokens; a whole optional group has its own `add`. */
const OPTIONAL_DEFAULTS: Record<string, TokenChange["value"]> = {
  "typography.family.display": { $ref: "typography.family.sans" },
  "typography.family.handwriting": "Caveat, cursive",
  "motion.easing.spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
};

/** Row names of a group: color names once per pair of themes, full paths elsewhere. */
export function rowsOf(section: SectionId, group: TokenGroup): string[] {
  const prefix = section === "color" ? `themes.light.color.${group.prefix}` : group.prefix;
  return [...TOKEN_SPECS.keys()]
    .filter((path) => path.startsWith(prefix))
    .map((path) => (section === "color" ? path.replace("themes.light.color.", "") : path));
}

export const pathsOfRow = (row: string): string[] =>
  TOKEN_SPECS.has(row) ? [row] : [`themes.light.color.${row}`, `themes.dark.color.${row}`];

export function sectionOf(path: string): SectionId {
  if (path.startsWith("themes.")) return "color";
  return (
    SECTIONS.find((section) => section.groups.some((group) => path.startsWith(group.prefix)))?.id ??
    "color"
  );
}

/** Optional tokens of a group that the document leaves out, addable one by one. */
export function missingOptional(document: TokenDocument, group: TokenGroup): TokenChange[] {
  if (group.optional) return [];
  return Object.entries(OPTIONAL_DEFAULTS).flatMap(([path, value]) =>
    path.startsWith(group.prefix) && valueAt(document, path) === undefined ? [{ path, value }] : [],
  );
}

export const isOptional = (path: string) => TOKEN_SPECS.get(path)?.optional ?? false;
