import type { Metadata } from "next";
import { Preview } from "./preview";
import "./preview.css";

export const metadata: Metadata = {
  title: "Preview · Prism Studio",
  robots: { index: false },
};

export default function StudioPreviewPage() {
  return <Preview />;
}
