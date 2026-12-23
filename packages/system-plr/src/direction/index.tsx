"use client";

import * as React from "react";

export type TextDirection = "ltr" | "rtl";

const DirectionContext = React.createContext<TextDirection | undefined>(undefined);

export interface DirectionProviderProps {
  dir: TextDirection;
  children?: React.ReactNode;
}

/**
 * Tells components which way the page reads. Without it they follow the page
 * around them, which is only known in the browser; wrap a
 * server-rendered right-to-left app in it so the first paint is already right.
 */
export function DirectionProvider({ dir, children }: DirectionProviderProps) {
  return <DirectionContext.Provider value={dir}>{children}</DirectionContext.Provider>;
}

const readDocument = (): TextDirection =>
  document.documentElement.getAttribute("dir") === "rtl" ? "rtl" : "ltr";
const readServer = (): TextDirection => "ltr";
const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ["dir"] });
  return () => observer.disconnect();
};

/** The direction for a component: its own `dir`, then the provider, then the document. */
export function useDirection(dir?: TextDirection): TextDirection {
  const provided = React.useContext(DirectionContext);
  const documentDirection = React.useSyncExternalStore(subscribe, readDocument, readServer);
  return dir ?? provided ?? documentDirection;
}

/**
 * The direction a product states: the component's own `dir`, then the provider.
 * `undefined` leaves the choice to core, which follows the page around the
 * component, including a `dir` set on a part of it.
 */
export function useOwnDirection(dir?: TextDirection): TextDirection | undefined {
  const provided = React.useContext(DirectionContext);
  return dir ?? provided;
}
