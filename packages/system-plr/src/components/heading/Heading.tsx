import * as React from "react";
import {
  cn,
  type HeadingLevel,
  type HeadingProps as CoreHeadingProps,
} from "@prism-system/ui-core";

export type { HeadingLevel };
export type HeadingSize = "display" | "xl" | "lg" | "md" | "sm" | "xs";
export interface HeadingProps extends CoreHeadingProps {
  /** Visual size, independent of `level`. Defaults to the size that matches the level. */
  size?: HeadingSize;
}

/** A section heading. `level` sets the document outline; `size` only changes how it looks. */
export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  { level, size, className, ...props },
  ref,
) {
  const Tag = `h${level}` as `h${HeadingLevel}`;
  return (
    <Tag
      ref={ref}
      data-size={size}
      className={cn(
        "maivand-plr-ui",
        "maivand-plr-heading",
        `maivand-plr-heading-${level}`,
        className,
      )}
      {...props}
    />
  );
});
Heading.displayName = "Heading";
