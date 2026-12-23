"use client";

import { useSyncExternalStore } from "react";

export type ReadingDirection = "ltr" | "rtl";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
  return () => observer.disconnect();
}

const readDocument = (): ReadingDirection =>
  document.documentElement.dir === "rtl" ? "rtl" : "ltr";

const readServer = (): ReadingDirection => "ltr";

/**
 * The direction a component should use: its own `dir`, or the one on `<html>`.
 *
 * Radix writes `dir="ltr"` on menus, listboxes, tabs, and radio groups that get no
 * direction, which turns them back to left-to-right inside a right-to-left page. The
 * server cannot see `<html dir>`, so its first markup is left-to-right unless `dir` is set.
 */
export function useReadingDirection(dir?: ReadingDirection): ReadingDirection {
  const ambient = useSyncExternalStore(subscribe, readDocument, readServer);
  return dir ?? ambient;
}
