"use client";

import * as React from "react";
import { RECIPE_CATEGORIES } from "@prism-system/contract/catalog";
import { withParts } from "../showcase-ui/system-theme";
import type { RegisteredSystem } from "../registry";
import { compatibilityWith, missingParts, recipeOwner, recipes } from "./recipe-library";
import { RecipeShell } from "./recipe-shell";

const categoryTitles: Record<(typeof RECIPE_CATEGORIES)[number], string> = {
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

export function RecipeList() {
  return <RecipeShell>{({ system }) => <Catalog system={system} />}</RecipeShell>;
}

function Catalog({ system }: { system: RegisteredSystem }) {
  const { Heading, Text } = system.components;
  const ready = recipes.filter((recipe) => compatibilityWith(recipe, system)?.status === "ready");
  return (
    <main className="recipe-page">
      <Heading level={1}>Recipes</Heading>
      <Text as="span">
        Tested screens built from Prism components. Copy the source, keep your data and routes.{" "}
        {ready.length} of {recipes.length} work with {system.name}.
      </Text>
      {RECIPE_CATEGORIES.map((category) => {
        const entries = recipes.filter((recipe) => recipe.category === category);
        if (entries.length === 0) return null;
        return (
          <section key={category} aria-labelledby={`category-${category}`}>
            <Heading level={2} id={`category-${category}`}>
              {categoryTitles[category]}
            </Heading>
            <ul className="recipe-grid">
              {entries.map((recipe) => (
                <li key={recipe.id}>
                  <RecipeCard system={system} recipe={recipe} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

function RecipeCard({
  system,
  recipe,
}: {
  system: RegisteredSystem;
  recipe: (typeof recipes)[number];
}) {
  const Card = withParts(system.components.Card, "Header", "Title", "Description", "Content");
  const { Badge, Link, Text } = system.components;
  const missing = missingParts(recipe, system);
  return (
    <Card>
      <Card.Header>
        <Card.Title>
          <Link href={`/recipes/${recipe.id}?system=${system.id}`}>{recipe.title}</Link>
        </Card.Title>
        <Card.Description>{recipe.summary}</Card.Description>
      </Card.Header>
      <Card.Content>
        <div className="recipe-badges">
          {missing.length === 0 ? (
            <Badge variant="success">Works with {system.name}</Badge>
          ) : (
            <Badge variant="warning">Not in {system.name}</Badge>
          )}
          {recipe.platforms.native && <Badge variant="outline">React Native</Badge>}
          {recipeOwner(recipe.id) && <Badge variant="outline">Project recipe</Badge>}
        </div>
        {missing.length > 0 && <Text>Needs {missing.join(", ")}</Text>}
      </Card.Content>
    </Card>
  );
}
