import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@prism-system/recipes/live.css";
import "@prism-examples/habit-kit/recipes.css";
import "../../recipes.css";
import { allRecipes, findRecipe } from "../../recipe-index";
import { RecipePreview } from "../../recipe-preview";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return allRecipes.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findRecipe((await params).id)?.title };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!findRecipe(id)) notFound();
  return <RecipePreview id={id} />;
}
