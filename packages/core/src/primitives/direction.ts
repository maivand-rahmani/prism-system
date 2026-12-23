"use client";

import * as React from "react";

import type { Direction } from "../types/common.js";
import { useIsomorphicLayoutEffect } from "../hooks/useIsomorphicLayoutEffect.js";

/**
 * Text direction for the Radix roots.
 *
 * Radix assumes left-to-right unless it is told otherwise, and writes that
 * assumption into the DOM as `dir="ltr"`, which turns a component around inside
 * a right-to-left page. Core therefore reads the direction the page really has
 * and leaves the attribute out unless a product sets `dir` itself.
 */

const listenersByDocument = new WeakMap<Document, Set<() => void>>();

/** Call `listener` whenever a `dir` attribute changes anywhere in the document. */
function observeDirection(document: Document, listener: () => void): () => void {
  const existing = listenersByDocument.get(document);
  if (existing) {
    existing.add(listener);
    return () => existing.delete(listener);
  }
  const listeners = new Set([listener]);
  listenersByDocument.set(document, listeners);
  // One observer per document, kept for its lifetime: `dir` changes are rare.
  new MutationObserver(() => listeners.forEach((notify) => notify())).observe(document, {
    attributes: true,
    attributeFilter: ["dir"],
    subtree: true,
  });
  return () => listeners.delete(listener);
}

function readDirection(element: Element): Direction {
  return getComputedStyle(element).direction === "rtl" ? "rtl" : "ltr";
}

export interface ResolvedDirection {
  /** Direction for behavior: arrow keys, popup alignment, submenu side. */
  direction: Direction;
  /** The `dir` attribute to render, or `undefined` to inherit the page's. */
  attribute: Direction | undefined;
  /** Attach to the element whose surroundings decide the direction. */
  setAnchor: (element: Element | null) => void;
}

/** The direction a component should follow: its own `dir`, or the page around it. */
export function useResolvedDirection(attribute: Direction | undefined): ResolvedDirection {
  const [inherited, setInherited] = React.useState<Direction>("ltr");
  const anchorRef = React.useRef<Element | null>(null);

  const refresh = React.useCallback(() => {
    setInherited(readDirection(anchorRef.current ?? document.documentElement));
  }, []);
  const setAnchor = React.useCallback(
    (element: Element | null) => {
      anchorRef.current = element;
      if (element) refresh();
    },
    [refresh],
  );
  useIsomorphicLayoutEffect(() => {
    refresh();
    return observeDirection(anchorRef.current?.ownerDocument ?? document, refresh);
  }, [refresh]);

  return { direction: attribute ?? inherited, attribute, setAnchor };
}

/**
 * The child for a Radix root rendered with `asChild`. Radix always writes `dir`
 * on its root element; the child's own value, even `undefined`, wins over it.
 */
export function directedChild(
  children: React.ReactNode,
  asChild: boolean | undefined,
  attribute: Direction | undefined,
): React.ReactNode {
  if (!asChild) return React.createElement("div", { dir: attribute }, children);
  if (!React.isValidElement<{ dir?: string }>(children)) return children;
  return React.cloneElement(children, { dir: children.props.dir ?? attribute });
}

/** What a popup root shares with its trigger, which is the root's only element in the page. */
export type DirectionAnchor = Pick<ResolvedDirection, "attribute" | "setAnchor">;
