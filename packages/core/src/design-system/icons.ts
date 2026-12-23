/**
 * The shared, optional Prism icon catalog for the web.
 *
 * Icons are deliberately **not** part of the component contract. The neutral
 * vocabulary of fifty semantic names lives in `@prism-system/contract`, because
 * a native package may ship the same names; it is re-exported here unchanged. A
 * system's generated `design-system.json` manifest declares the names it really
 * provides; a name absent from that declaration is unavailable, and core must
 * never imply otherwise.
 *
 * Core owns only the public web prop shape. It owns no SVG path data, no Lucide
 * dependency, no colors, no stroke width, no motion, and no runtime that
 * renders an icon. Each design system owns its visual implementation and
 * exports one component per declared name from its own `./icons` entrypoint
 * using the stable `${Name}Icon` export convention.
 *
 * @packageDocumentation
 */

import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from "react";

export {
  ICON_CATEGORIES,
  ICON_EXPORT_SUFFIX,
  ICON_NAMES,
  iconExportName,
  iconNameFromExportName,
  iconNamesInCategory,
  isCanonicalIconExportName,
  isIconName,
  type IconCategory,
  type IconExportName,
  type IconName,
} from "@prism-system/contract";

/* -------------------------------------------------------------------------- */
/* Public prop and component shape                                            */
/* -------------------------------------------------------------------------- */

/**
 * Props shared by every Prism icon component.
 *
 * Icons are SVGs that inherit `currentColor` by default, so `color` must never
 * be required at the call site. The design system owns the default stroke
 * width, line caps, fill, optical size, and any optional motion; the shared API
 * only standardizes the cross-system behavior below.
 *
 * - `size` sets both width and height. A design system chooses its default
 *   (Prism's convention is `1em` so an icon follows its text or control), and
 *   explicit numeric or CSS-length values remain possible.
 * - `className`, `style`, and every standard SVG attribute pass through.
 * - `ref` is part of the published component type because implementations use
 *   `forwardRef`, which works with every supported React version.
 * - Decorative icons are the safe default: without an accessible name the
 *   rendered SVG is hidden from assistive technology and cannot receive focus.
 *   Pass `label` (or `aria-label`/`aria-labelledby`) only when the icon itself
 *   conveys meaning. An icon-only button should instead own its accessible name
 *   and keep its icon decorative.
 * - `decorative: true` forces the safe hidden treatment even if a label is
 *   present, which is useful for purely ornamental repeats.
 */
export interface IconProps extends SVGProps<SVGSVGElement> {
  /** Square rendered size; a system default such as `"1em"` is applied. */
  size?: number | string;
  /** Accessible name for a meaningful icon. Omit for decorative icons. */
  label?: string;
  /** Force decorative treatment (hidden from assistive technology). */
  decorative?: boolean;
}

/**
 * The stable public type of every icon component a design system exports.
 *
 * Implementations must accept {@link IconProps} and forward an SVG `ref`. The
 * concrete visual implementation (Lucide, a local SVG, or a future custom
 * drawing) is not part of this type, so it can be replaced without changing a
 * consumer import.
 */
export type IconComponent = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;
