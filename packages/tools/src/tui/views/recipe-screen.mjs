import { Text } from "ink";
import { List } from "runeframe";
import { compatibilityProblems } from "../../project-catalog.mjs";
import { InlineTaskActions } from "../components/InlineTaskActions.mjs";
import { recipeEntries, recipeKey } from "../utils/catalog-view.mjs";
import { Heading, catalogDetail, h, line, paragraph, rule, statusBadge } from "../primitives.mjs";

/** Why no installed package can run a recipe, or that one can. */
function recipeFit(recipe) {
  if (recipe.available) return "yes";
  const problems = compatibilityProblems(recipe);
  return problems.length > 0 ? `no: ${problems.join(". ")}` : "no: not made for this platform";
}

function recipeDetails(recipe) {
  const targets = Object.entries(recipe.platforms);
  return paragraph(
    [
      rule("SELECTED RECIPE", "recipe-detail-rule"),
      h(Heading, { key: "recipe-title", compact: true }, recipe.title),
      h(Text, { key: "recipe-summary", wrap: "wrap" }, recipe.summary),
      catalogDetail("WORKS WITH INSTALLED", recipeFit(recipe), "recipe-fit"),
      ...targets.map(([platform, target]) =>
        catalogDetail(
          `SOURCE · ${platform.toUpperCase()}`,
          `${recipe.directory}/${target.source.replace(/^\.\//, "")}`.replace(/^\.\//, ""),
          `recipe-source-${platform}`,
        ),
      ),
      ...targets.map(([platform, { components, icons, additional = [] }]) =>
        catalogDetail(
          `USES · ${platform.toUpperCase()}`,
          [...components, ...additional, ...icons.map((icon) => `${icon} icon`)].join(", "),
          `recipe-uses-${platform}`,
        ),
      ),
      catalogDetail("STATES", recipe.states.join(", "), "recipe-states"),
    ],
    { key: "recipe-details", marginTop: 1 },
  );
}

const EMPTY_TEXT =
  "This project has no recipes yet. Add @prism-system/recipes, or keep your own in recipes.json.";

export function renderRecipes(props) {
  const { recipeCatalog, recipeError, recipeQuery, selectedRecipeKey, setSelectedRecipeKey } =
    props;
  const actions = (keys) =>
    h(InlineTaskActions, {
      key: "recipe-actions",
      actions: props.screenActions,
      keys,
      focusedKey: props.focusedFooterAction,
      onFocusChange: props.setFocusedFooterAction,
      busy: props.operation?.status === "loading",
    });
  if (recipeError !== null) {
    return paragraph([
      line(
        [
          statusBadge("error", "Recipes unavailable", "status"),
          h(Text, { key: "error", wrap: "wrap" }, recipeError),
        ],
        { key: "recipe-error" },
      ),
      actions(["reload-recipes", "refresh-project"]),
    ]);
  }
  if (recipeCatalog === null) return h(Text, { dimColor: true }, "Reading the installed recipes…");

  const recipes = recipeEntries(recipeCatalog, { query: recipeQuery });
  const selected =
    recipes.find((recipe) => recipeKey(recipe) === selectedRecipeKey) ?? recipes[0] ?? null;
  const { problems } = recipeCatalog;
  const { available, total } = recipeCatalog.counts;
  return paragraph([
    h(Heading, { key: "title" }, "Recipes"),
    actions(["search-recipes", "clear-filter", "reload-recipes", "refresh-project"]),
    h(
      Text,
      { key: "counts", dimColor: true },
      `${available} ready · ${total - available} not ready${
        recipeQuery ? ` · ${recipes.length} match filter: ${recipeQuery}` : ""
      }`,
    ),
    problems.length > 0 &&
      h(
        Text,
        { key: "recipe-problems", color: "yellow", wrap: "wrap" },
        `Fix first: ${problems[0]}${problems.length > 1 ? ` (and ${problems.length - 1} more)` : ""}`,
      ),
    recipes.length === 0
      ? h(
          Text,
          { key: "empty", dimColor: true, wrap: "wrap" },
          recipeQuery
            ? "No recipes match this filter. Every word must occur; Esc clears it."
            : EMPTY_TEXT,
        )
      : h(List, {
          key: "recipe-list",
          items: recipes.map((recipe) => ({
            id: recipeKey(recipe),
            label:
              `${recipe.available ? "READY" : "NOT READY"}  ${recipe.id}` +
              `${recipe.source === null ? " · this project" : ""}`,
            description: "",
          })),
          selectedId: recipeKey(selected),
          onSelect: setSelectedRecipeKey,
          renderItem: (item, { focused, selected: isSelected }) =>
            h(
              Text,
              {
                bold: focused || isSelected,
                color: focused ? "cyan" : undefined,
                wrap: "truncate-end",
              },
              `${isSelected ? "› " : "  "}${item.label}`,
            ),
          maxVisible: Math.max(3, Math.min(8, props.rows - 19)),
        }),
    selected !== null && recipeDetails(selected),
    h(
      Text,
      { key: "recipe-note", dimColor: true, wrap: "wrap" },
      "A recipe is source to copy and adapt, not a component to import.",
    ),
  ]);
}
