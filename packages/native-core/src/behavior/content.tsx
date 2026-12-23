import { Children, createContext, isValidElement, useContext, type ReactNode } from "react";

/**
 * React Native has no `currentColor`. A component that paints its own surface
 * publishes the matching ink here, and icons and text inside it follow.
 */
const ContentColorContext = createContext<string | null>(null);

export const ContentColorProvider = ContentColorContext.Provider;

/** The ink of the nearest colored surface, or `null` outside one. */
export function useContentColor(): string | null {
  return useContext(ContentColorContext);
}

/**
 * The plain text inside a node, for accessible names that React Native cannot
 * derive by itself. Text produced inside a custom component is not visible here.
 */
export function textContent(node: ReactNode): string {
  const parts: string[] = [];
  Children.forEach(node, (child) => {
    if (typeof child === "string" || typeof child === "number") parts.push(String(child));
    else if (isValidElement<{ children?: ReactNode }>(child)) {
      parts.push(textContent(child.props.children));
    }
  });
  return parts.join("").replace(/\s+/g, " ").trim();
}

/** Whether a node is only text, and therefore must be wrapped in a `Text`. */
export function isPlainText(node: ReactNode): boolean {
  const children = Children.toArray(node);
  return (
    children.length > 0 &&
    children.every((child) => typeof child === "string" || typeof child === "number")
  );
}
