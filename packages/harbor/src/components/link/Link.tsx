import * as React from "react";
import type { LinkProps } from "@prism-system/ui-core";
export type { LinkProps };
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { className, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      className={["maivand-harbor-ui", "maivand-harbor-link", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
});
