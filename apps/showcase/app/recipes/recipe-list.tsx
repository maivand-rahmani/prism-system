"use client";

import * as React from "react";
import { RECIPE_CATEGORIES } from "@prism-system/contract/catalog";
import { Badge, Heading, Text } from "@prism-system/ui-system-a";
import Link from "next/link";
import type { ThemeMode } from "../showcase-ui/system-theme";
import type { RegisteredSystem } from "../registry";
import { compatibilityWith, missingParts, recipeOwner, recipes } from "./recipe-library";
import { RecipeShell } from "./recipe-shell";

export const categoryTitles: Record<(typeof RECIPE_CATEGORIES)[number], string> = {
  layout: "Layout",
  navigation: "Navigation",
  dashboard: "Dashboards",
  form: "Forms",
  auth: "Sign-in",
  settings: "Settings",
  list: "Lists",
  table: "Tables",
  information: "Information pages",
};

const groups = RECIPE_CATEGORIES.map((category) => ({
  category,
  title: categoryTitles[category],
  entries: recipes.filter((recipe) => recipe.category === category),
})).filter(({ entries }) => entries.length > 0);

type Filter = (typeof RECIPE_CATEGORIES)[number] | "all";

export function RecipeList() {
  const [filter, setFilter] = React.useState<Filter>("all");
  const options: Array<{ id: Filter; title: string; count: number }> = [
    { id: "all", title: "All recipes", count: recipes.length },
    ...groups.map(({ category, title, entries }) => ({
      id: category,
      title,
      count: entries.length,
    })),
  ];
  return (
    <RecipeShell
      railLabel="Recipe categories"
      rail={() => (
        <div className="app-list" role="group" aria-label="Categories">
          {options.map(({ id, title, count }) => (
            <button
              key={id}
              type="button"
              className="app-item"
              aria-pressed={id === filter}
              onClick={() => setFilter(id)}
            >
              <span>{title}</span> <span className="app-count">{count}</span>
            </button>
          ))}
        </div>
      )}
    >
      {({ system, mode }) => <Catalog system={system} mode={mode} filter={filter} />}
    </RecipeShell>
  );
}

function Catalog({
  system,
  mode,
  filter,
}: {
  system: RegisteredSystem;
  mode: ThemeMode;
  filter: Filter;
}) {
  const ready = recipes.filter((recipe) => compatibilityWith(recipe, system)?.status === "ready");
  const shown = groups.filter(({ category }) => filter === "all" || category === filter);
  // The system comes from the address after the first paint; a thumbnail loads once, for it.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <div className="recipe-page">
      <div className="recipe-head">
        <Heading level={1}>Recipes</Heading>
        <Text>
          Tested screens built from Prism components. Copy the source, keep your data and routes.{" "}
          {ready.length} of {recipes.length} work with {system.name}.
        </Text>
      </div>
      <ul className="recipe-grid">
        {shown.flatMap(({ title, entries }) =>
          entries.map((recipe) => (
            <li key={recipe.id}>
              <RecipeCard
                system={system}
                mode={mode}
                recipe={recipe}
                kind={title}
                pictured={mounted}
              />
            </li>
          )),
        )}
      </ul>
    </div>
  );
}

function RecipeCard({
  system,
  mode,
  recipe,
  kind,
  pictured,
}: {
  system: RegisteredSystem;
  mode: ThemeMode;
  recipe: (typeof recipes)[number];
  kind: string;
  pictured: boolean;
}) {
  const missing = missingParts(recipe, system);
  const query = new URLSearchParams({ system: system.id, theme: mode });
  return (
    <article className="recipe-card">
      {/* A picture of the real screen; the title below is the way in. */}
      <div className="recipe-thumb" aria-hidden="true">
        {missing.length > 0 ? (
          <span>Not in {system.name}</span>
        ) : pictured ? (
          <iframe
            title={`${recipe.title}, thumbnail`}
            src={`/recipes/${recipe.id}/preview?${query}`}
            loading="lazy"
            tabIndex={-1}
          />
        ) : null}
      </div>
      <div className="recipe-card-body">
        <p className="recipe-kind">{kind}</p>
        <h2>
          <Link prefetch={false} href={`/recipes/${recipe.id}?system=${system.id}`}>
            {recipe.title}
          </Link>
        </h2>
        <p>{recipe.summary}</p>
        {missing.length > 0 && <p>Needs {missing.join(", ")}</p>}
        {(recipe.platforms.native || recipeOwner(recipe.id)) && (
          <div className="recipe-badges">
            {recipe.platforms.native && <Badge variant="outline">React Native</Badge>}
            {recipeOwner(recipe.id) && <Badge variant="outline">Project recipe</Badge>}
          </div>
        )}
      </div>
    </article>
  );
}
