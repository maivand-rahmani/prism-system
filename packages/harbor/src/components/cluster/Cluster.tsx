import * as React from "react";
import { cn, type ClusterProps } from "@prism-system/ui-core";

export type { ClusterProps };

export const Cluster = React.forwardRef<HTMLDivElement, ClusterProps>(function Cluster(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("maivand-harbor-ui", "maivand-harbor-cluster", className)}
      {...props}
    />
  );
});
Cluster.displayName = "Cluster";
