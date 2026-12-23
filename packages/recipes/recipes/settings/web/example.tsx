"use client";

import * as React from "react";
import type { RecipeExampleProps } from "@prism-system/recipes/live";
import { content, dariLabels } from "../example-data";
import { Settings, settingsLabels, type SettingsSource } from "./settings";

export function Example({ state, locale }: RecipeExampleProps) {
  const { values, languages, weekStarts } = content[locale];
  const [retried, setRetried] = React.useState(false);
  // The error example fails twice: once to load, once to save. Then everything works.
  const failSave = React.useRef(state === "error");
  const source: SettingsSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", values };

  async function save() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (failSave.current) {
      failSave.current = false;
      throw new Error("The server did not answer.");
    }
  }

  return (
    <Settings
      source={source}
      languages={languages}
      weekStarts={weekStarts}
      onSave={save}
      onRetry={() => setRetried(true)}
      initialSaveStatus={state === "success" ? "saved" : "idle"}
      labels={locale === "fa" ? dariLabels : settingsLabels}
    />
  );
}
