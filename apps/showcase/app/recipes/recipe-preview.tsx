"use client";

import type { RecipeState } from "@prism-system/contract/catalog";
import {
  RECIPE_LOCALES,
  type RecipeExampleProps,
  type RecipeLocale,
} from "@prism-system/recipes/live";
import * as React from "react";
import { registeredSystems } from "../registry";
import { tokenAt } from "../showcase-ui/system-theme";
import { getRecipe, loadExample } from "./recipe-library";

type Loaded = {
  Example: React.ComponentType<RecipeExampleProps>;
  props: RecipeExampleProps;
  uiClass: string;
};

/**
 * One recipe on an empty page, as a product would show it. The address chooses
 * the system, state, language, and theme; Showcase frames it and the browser
 * checks open it directly.
 */
export function RecipePreview({ id }: { id: string }) {
  const [loaded, setLoaded] = React.useState<Loaded | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);

  React.useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const system =
      registeredSystems.find((item) => item.id === query.get("system")) ?? registeredSystems[0]!;
    const requested = query.get("state") as RecipeState | null;
    const state = getRecipe(id)?.states.find((item) => item === requested) ?? "default";
    const locale: RecipeLocale =
      RECIPE_LOCALES.find((item) => item === query.get("locale")) ?? RECIPE_LOCALES[0];

    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === "fa" ? "rtl" : "ltr";
    const theme = query.get("theme");
    if (theme === "light" || theme === "dark") {
      root.dataset.prismTheme = theme;
      root.style.colorScheme = theme;
    }
    const canvas = tokenAt(
      system.tokens,
      `themes.${root.dataset.prismTheme === "dark" ? "dark" : "light"}.color.surface.canvas`,
    );
    root.style.background = document.body.style.background = String(canvas);

    loadExample(id, system).then(
      (Example) => setLoaded({ Example, props: { state, locale }, uiClass: system.uiClass }),
      (error: unknown) => setProblem(error instanceof Error ? error.message : String(error)),
    );
  }, [id]);

  if (problem) return <p role="alert">{problem}</p>;
  if (!loaded) return null;
  const { Example, props, uiClass } = loaded;
  return (
    // Several systems share this document, so the tokens come from the nearest UI class.
    <div className={`${uiClass} recipe-stage`} data-recipe={id}>
      <Example {...props} />
    </div>
  );
}
