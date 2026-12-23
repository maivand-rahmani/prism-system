import * as React from "react";
import type { TextProps } from "@prism-system/ui-core";
export type { TextProps };
export const Text = React.forwardRef<HTMLElement, TextProps>(function Text(
  { as: Tag = "p", className, ...props },
  ref,
) {
  return (
    <Tag
      ref={ref as never}
      className={["maivand-harbor-ui", "maivand-harbor-text", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
});
