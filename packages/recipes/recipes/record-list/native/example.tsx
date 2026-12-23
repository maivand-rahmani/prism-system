import * as React from "react";
import type { RecipeExampleProps } from "@prism-system/recipes/live";
import { dariLabels, records } from "../example-data";
import { RecordList, recordListLabels, type RecordSource } from "./record-list";

export function Example({ state, locale }: RecipeExampleProps) {
  const [items, setItems] = React.useState(state === "empty" ? [] : records[locale]);
  const [retried, setRetried] = React.useState(false);
  const source: RecordSource =
    state === "loading"
      ? { status: "loading" }
      : state === "error" && !retried
        ? { status: "error" }
        : { status: "ready", records: items };
  return (
    <RecordList
      source={source}
      onCreate={() => setItems(records[locale])}
      onOpen={() => {}}
      onRename={() => {}}
      onStatusChange={({ id }, status) =>
        setItems((current) =>
          current.map((record) => (record.id === id ? { ...record, status } : record)),
        )
      }
      onRetry={() => setRetried(true)}
      labels={locale === "fa" ? dariLabels : recordListLabels}
    />
  );
}
