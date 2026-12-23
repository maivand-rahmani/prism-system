import * as React from "react";
import type { StackProps } from "@prism-system/ui-core";
export type { StackProps };
export const Stack = React.forwardRef<HTMLElement, StackProps>(function Stack(
  { as = "div", direction = "vertical", wrap = false, className, ...props },
  ref,
) {
  const Tag = as as React.ElementType;
  return (
    <Tag
      ref={ref}
      className={[
        "maivand-harbor-ui",
        "maivand-harbor-stack",
        `maivand-harbor-stack-${direction}`,
        wrap && "maivand-harbor-stack-wrap",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
});
