/**
 * The shared, optional Prism icon vocabulary.
 *
 * Fifty semantic names any design system may ship in whole, in part, or not at
 * all, on any platform. This module owns the vocabulary only: no path data, no
 * component, no color, stroke, size, or motion. Availability is always the
 * verified `publicApi["./icons"]` list of an installed system's manifest and is
 * never implied by this list.
 */

/**
 * The five canonical semantic groups, in presentation order. Membership is
 * documentation and tooling metadata, never an availability list.
 */
export const ICON_CATEGORIES = Object.freeze(
  /** @type {const} */ ({
    navigation: [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "ChevronLeft",
      "ChevronRight",
      "ChevronUp",
      "ChevronDown",
      "Menu",
      "Home",
    ],
    actions: [
      "Plus",
      "Minus",
      "Close",
      "Check",
      "Search",
      "Filter",
      "Settings",
      "Edit",
      "Trash",
      "Copy",
    ],
    files: [
      "Download",
      "Upload",
      "Share",
      "Link",
      "ExternalLink",
      "File",
      "Folder",
      "Image",
      "Calendar",
      "Clock",
    ],
    feedback: [
      "Info",
      "Help",
      "Warning",
      "Error",
      "Success",
      "Loading",
      "Eye",
      "EyeOff",
      "Lock",
      "Unlock",
    ],
    interface: [
      "User",
      "Users",
      "Mail",
      "Bell",
      "Heart",
      "Star",
      "MoreHorizontal",
      "MoreVertical",
      "Refresh",
      "LogOut",
    ],
  }),
);

/**
 * All fifty canonical icon names, in canonical order.
 *
 * Names are semantic and stable. A system may implement `Close` with any
 * drawing and replace it later without changing the public name.
 */
export const ICON_NAMES = Object.freeze(
  /** @type {const} */ ([
    ...ICON_CATEGORIES.navigation,
    ...ICON_CATEGORIES.actions,
    ...ICON_CATEGORIES.files,
    ...ICON_CATEGORIES.feedback,
    ...ICON_CATEGORIES.interface,
  ]),
);

/** @typedef {keyof typeof ICON_CATEGORIES} IconCategory A canonical icon group key. */
/** @typedef {(typeof ICON_NAMES)[number]} IconName A canonical icon name, e.g. `"Search"`. */

/** The one stable suffix every public icon component export uses. */
export const ICON_EXPORT_SUFFIX = /** @type {const} */ ("Icon");

/** @typedef {`${IconName}Icon`} IconExportName A public icon export name, e.g. `"SearchIcon"`. */

/** @type {ReadonlySet<string>} */
const ICON_NAME_SET = new Set(ICON_NAMES);

/**
 * The public export name for a canonical icon name.
 *
 * @param {IconName} name
 * @returns {IconExportName}
 */
export function iconExportName(name) {
  return `${name}${ICON_EXPORT_SUFFIX}`;
}

/** Every public icon export name, in canonical order. */
export const ICON_EXPORT_NAMES = Object.freeze(ICON_NAMES.map(iconExportName));

/**
 * Whether a value is a canonical icon name. Says nothing about availability.
 *
 * @param {unknown} value
 * @returns {value is IconName}
 */
export function isIconName(value) {
  return typeof value === "string" && ICON_NAME_SET.has(value);
}

/**
 * Every icon name in one canonical group, in canonical order.
 *
 * @param {IconCategory} category
 * @returns {readonly IconName[]}
 */
export function iconNamesInCategory(category) {
  return ICON_CATEGORIES[category];
}

/**
 * Whether a public export name is exactly a canonical icon export.
 *
 * @param {unknown} value
 * @returns {value is IconExportName}
 */
export function isCanonicalIconExportName(value) {
  if (typeof value !== "string" || !value.endsWith(ICON_EXPORT_SUFFIX)) return false;
  return isIconName(value.slice(0, -ICON_EXPORT_SUFFIX.length));
}

/**
 * The canonical icon name behind a public export name, or `null`.
 *
 * @param {unknown} value
 * @returns {IconName | null}
 */
export function iconNameFromExportName(value) {
  if (!isCanonicalIconExportName(value)) return null;
  return /** @type {IconName} */ (value.slice(0, -ICON_EXPORT_SUFFIX.length));
}
