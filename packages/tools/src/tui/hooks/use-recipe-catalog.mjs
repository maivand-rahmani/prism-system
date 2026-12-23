import { useCallback, useState } from "react";
import { failuresOf, messageOf } from "../utils/format.mjs";

/** The recipes of the project and its packages, read once when their tab opens. */
export function useRecipeCatalog(services) {
  const [recipeCatalog, setRecipeCatalog] = useState(null);
  const [recipeError, setRecipeError] = useState(null);
  const [recipeQuery, setRecipeQuery] = useState("");
  const [recipeDraft, setRecipeDraft] = useState("");
  const [selectedRecipeKey, setSelectedRecipeKey] = useState(null);

  const readRecipes = useCallback(() => {
    setRecipeCatalog(null);
    setRecipeError(null);
    try {
      const result = services.listRecipes({});
      if (result?.ok) setRecipeCatalog(result);
      else setRecipeError(failuresOf(result).join(" ") || "Recipes could not be read.");
    } catch (error) {
      setRecipeError(messageOf(error));
    }
  }, [services]);

  const openRecipes = useCallback(() => {
    if (recipeCatalog === null && recipeError === null) readRecipes();
  }, [readRecipes, recipeCatalog, recipeError]);

  /** Another design system can use other recipes, so the next visit reads again. */
  const forgetRecipes = useCallback(() => {
    setRecipeCatalog(null);
    setRecipeError(null);
  }, []);

  return {
    recipeCatalog,
    recipeError,
    recipeQuery,
    recipeDraft,
    selectedRecipeKey,
    setRecipeQuery,
    setRecipeDraft,
    setSelectedRecipeKey,
    readRecipes,
    openRecipes,
    forgetRecipes,
  };
}
