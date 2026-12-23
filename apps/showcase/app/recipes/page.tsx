import type { Metadata } from "next";
import "./recipes.css";
import { RecipeList } from "./recipe-list";

export const metadata: Metadata = {
  title: "Recipes · Maivand design systems",
  description: "Tested screens built from Prism components, live in every design system.",
};

export default function Page() {
  return <RecipeList />;
}
