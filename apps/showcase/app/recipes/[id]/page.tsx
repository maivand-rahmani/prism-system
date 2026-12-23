import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../recipes.css";
import { allRecipes, findRecipe } from "../recipe-index";
import { RecipeView } from "../recipe-view";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return allRecipes.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const recipe = findRecipe((await params).id);
  return { title: recipe?.title, description: recipe?.summary };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!findRecipe(id)) notFound();
  return <RecipeView id={id} />;
}
