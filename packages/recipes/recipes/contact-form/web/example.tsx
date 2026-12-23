"use client";

import type { RecipeExampleProps } from "@prism-system/recipes/live";
import { dariLabels, topics, written } from "../example-data";
import { ContactForm, contactFormLabels } from "./contact-form";

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 400));

export function Example({ state, locale }: RecipeExampleProps) {
  return (
    <ContactForm
      topics={topics[locale]}
      labels={locale === "fa" ? dariLabels : contactFormLabels}
      initialRequest={state === "default" ? undefined : written[locale]}
      initialStatus={state === "error" ? "failed" : state === "success" ? "sent" : "editing"}
      onSubmit={wait}
    />
  );
}
