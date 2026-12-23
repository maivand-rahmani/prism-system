/**
 * What the catalog tabs show for one section, group, and filter.
 *
 * Rendering, keyboard selection, and the live filter preview all read these
 * functions, so a filter always counts exactly the entries the tab will list.
 * Matching itself is the shared `catalog-query` used by the CLI. No React here.
 */

import {
  filterComponentCatalog,
  filterIconCatalog,
  filterTokenCatalog,
} from "../../catalog-query.mjs";

const list = (value) => (Array.isArray(value) ? value : []);
const isActive = (query) => typeof query === "string" && query.trim() !== "";

/**
 * A system component is available when the manifest lists it and never marks it
 * missing. A component the project adds carries its own answer.
 */
export function isComponentAvailable(catalog, component) {
  if (component.kind === "project") return component.available === true;
  const { name } = component;
  return list(catalog?.available).includes(name) && !list(catalog?.unavailable).includes(name);
}

/**
 * Components of one section, or every matching component of the catalog while a
 * filter is active: a filter that hid matches in another section would read as
 * "this component does not exist".
 */
export function componentEntries(catalog, { section = "required", query = "" } = {}) {
  const components = list(catalog?.components);
  if (isActive(query)) {
    const matching = filterComponentCatalog({ ...catalog, components }, { search: query });
    return [...matching.components, ...matching.project.components];
  }
  if (section === "project") return list(catalog?.project?.components);
  if (section !== "required" && section !== "optional") return [];
  return components.filter((component) => component[section] === true);
}

/** Tokens of one group, or every matching token of the catalog while filtering. */
export function tokenEntries(catalog, { group = null, query = "" } = {}) {
  const groups = list(catalog?.groups).map((entry) => ({ ...entry, tokens: list(entry.tokens) }));
  const total = groups.reduce((count, entry) => count + entry.tokens.length, 0);
  if (isActive(query)) {
    const matching = filterTokenCatalog({ ...catalog, groups }, { search: query }).groups;
    return {
      label: "all groups",
      total,
      tokens: matching.flatMap((entry) =>
        entry.tokens.map((token) => ({ ...token, group: token.group ?? entry.group })),
      ),
    };
  }
  const selected = groups.find((entry) => entry.group === group) ?? groups[0];
  const tokens = selected?.tokens ?? [];
  return { label: selected?.group ?? "No group", total: tokens.length, tokens };
}

/** Published icons, filtered. Unpublished names are never listed as importable. */
export function iconEntries(catalog, { query = "" } = {}) {
  return filterIconCatalog(
    { ...catalog, icons: list(catalog?.icons) },
    { search: query, available: true },
  ).icons;
}

const PREVIEW_NAMES = 6;

/** One line telling what a filter would list, before it is applied. */
export function filterPreviewText(view, draft, { componentCatalog, tokenCatalog, iconCatalog }) {
  if (!isActive(draft)) return "Type to filter. An empty filter shows everything.";
  const names =
    view === "component-search"
      ? componentEntries(componentCatalog, { query: draft }).map((entry) => entry.name)
      : view === "token-search"
        ? tokenEntries(tokenCatalog, { query: draft }).tokens.map(
            (token) => token.name ?? token.path,
          )
        : iconEntries(iconCatalog, { query: draft }).map((icon) => icon.name);
  if (names.length === 0) return "No matches. Every word must occur; try a shorter one.";
  const rest = names.length - PREVIEW_NAMES;
  return (
    `${names.length} match${names.length === 1 ? "" : "es"}: ` +
    `${names.slice(0, PREVIEW_NAMES).join(", ")}${rest > 0 ? `, and ${rest} more` : ""}`
  );
}
