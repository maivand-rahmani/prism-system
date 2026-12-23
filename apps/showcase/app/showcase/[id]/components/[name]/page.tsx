import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listComponentPages, readComponentPage } from "../../../../component-data";
import { ComponentPage } from "../../../../showcase-ui/component-page";

type Params = { params: Promise<{ id: string; name: string }> };

export const dynamicParams = false;
export const generateStaticParams = listComponentPages;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id, name } = await params;
  const data = readComponentPage(id, name);
  return data ? { title: `${data.component.name} · Prism Showcase` } : {};
}

export default async function ShowcaseComponentPage({ params }: Params) {
  const { id, name } = await params;
  const data = readComponentPage(id, name);
  if (!data) notFound();
  return <ComponentPage systemId={id} segment={name} data={data} />;
}
