/**
 * Search and filtering over the installed component, icon, and token catalogs.
 *
 * The CLI (`--search`, `--available`), the TUI filters, and any other front end
 * use these functions, so the same words find the same entries everywhere. They
 * read only the catalog objects they are given and never reach the network.
 */

const texts = (values) => values.flat().filter((value) => typeof value === "string");

/** Every whitespace-separated term must occur somewhere in the searchable text. */
export function matchesQuery(searchable, query) {
  const terms = String(query ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const text = texts(searchable).join(" ").toLowerCase();
  return terms.every((term) => text.includes(term));
}

const categoriesOf = (catalog, name) =>
  Object.entries(catalog?.capabilities?.categories ?? {})
    .filter(([, entry]) => [...(entry.required ?? []), ...(entry.optional ?? [])].includes(name))
    .map(([category]) => category);

/** Searchable text of one component or declared extension. */
export function componentSearchText(component, catalog) {
  return texts([
    component.name,
    component.id,
    component.description,
    component.summary,
    component.category,
    component.importPath,
    component.variants ?? [],
    component.sizes ?? [],
    component.members ?? [],
    categoriesOf(catalog, component.name),
  ]);
}

/** Searchable text of one recipe. */
export function recipeSearchText(recipe) {
  return texts([
    recipe.id,
    recipe.title,
    recipe.summary,
    recipe.category,
    recipe.states,
    recipe.source === null ? "this project" : recipe.source,
    ...Object.values(recipe.platforms).flatMap(({ components, additional = [] }) => [
      ...components,
      ...additional,
    ]),
  ]);
}

/** Searchable text of one icon. */
export function iconSearchText(icon) {
  return texts([icon.name, icon.exportName, icon.category, icon.importPath]);
}

/** Searchable text of one token, including every generated name. */
export function tokenSearchText(token) {
  return texts([
    token.name,
    token.path,
    token.group,
    token.theme,
    token.cssVariable,
    token.native,
    token.tailwind?.variable,
    token.tailwind?.utility,
    token.tailwind?.variant,
  ]);
}

/**
 * Components, extensions, and project components that match; `available` also
 * drops the ones the installed package cannot provide.
 */
export function filterComponentCatalog(catalog, { search = "", available = false } = {}) {
  const matches = (entry) =>
    matchesQuery(componentSearchText(entry, catalog), search) &&
    (!available || entry.available === true);
  const components = catalog.components.filter(matches);
  const extensions = (catalog.extensions ?? []).filter(matches);
  const project = {
    ...catalog.project,
    components: (catalog.project?.components ?? []).filter(matches),
  };
  const matched = components.length + extensions.length + project.components.length;
  return { ...catalog, components, extensions, project, filter: { search, available, matched } };
}

/** Recipes that match; `available` also drops the ones that miss a part. */
export function filterRecipeCatalog(catalog, { search = "", available = false } = {}) {
  const recipes = catalog.recipes.filter(
    (recipe) =>
      matchesQuery(recipeSearchText(recipe), search) && (!available || recipe.available === true),
  );
  return { ...catalog, recipes, filter: { search, available, matched: recipes.length } };
}

/** Icons that match; `available` also drops names the system does not publish. */
export function filterIconCatalog(catalog, { search = "", available = false } = {}) {
  const icons = catalog.icons.filter(
    (icon) => matchesQuery(iconSearchText(icon), search) && (!available || icon.available === true),
  );
  return { ...catalog, icons, filter: { search, available, matched: icons.length } };
}

/** Token groups reduced to matching tokens; groups without a match are dropped. */
export function filterTokenCatalog(catalog, { search = "" } = {}) {
  const groups = catalog.groups
    .map((entry) => ({
      ...entry,
      tokens: entry.tokens.filter((token) => matchesQuery(tokenSearchText(token), search)),
    }))
    .filter((entry) => entry.tokens.length > 0);
  const matched = groups.reduce((total, entry) => total + entry.tokens.length, 0);
  return { ...catalog, groups, filter: { search, matched } };
}
