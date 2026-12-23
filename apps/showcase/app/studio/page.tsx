import type { Metadata } from "next";
import { loadStudioSources } from "./load-sources";
import { Studio } from "./studio";
import "./studio.css";

export const metadata: Metadata = {
  title: "Prism Studio",
  description: "Create, edit, and compare Prism design systems on their canonical tokens.",
};

export const dynamic = "force-static";

export default function StudioPage() {
  return <Studio sources={loadStudioSources()} />;
}
