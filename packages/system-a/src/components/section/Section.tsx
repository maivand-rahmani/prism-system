import * as React from "react";
import {
  cn,
  type SectionContentProps,
  type SectionDescriptionProps,
  type SectionFooterProps,
  type SectionHeaderProps,
  type SectionProps,
  type SectionTitleProps,
} from "@prism-system/ui-core";

export type {
  SectionContentProps,
  SectionDescriptionProps,
  SectionFooterProps,
  SectionHeaderProps,
  SectionProps,
  SectionTitleProps,
};

const SectionRoot = React.forwardRef<HTMLElement, SectionProps>(function Section(
  { className, ...props },
  ref,
) {
  return (
    <section ref={ref} className={cn("maivand-a-ui", "maivand-a-section", className)} {...props} />
  );
});
SectionRoot.displayName = "Section";

export const SectionHeader = React.forwardRef<HTMLDivElement, SectionHeaderProps>(
  function SectionHeader({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-section-header", className)} {...props} />;
  },
);
SectionHeader.displayName = "SectionHeader";

export const SectionTitle = React.forwardRef<HTMLHeadingElement, SectionTitleProps>(
  function SectionTitle({ className, ...props }, ref) {
    return <h2 ref={ref} className={cn("maivand-a-section-title", className)} {...props} />;
  },
);
SectionTitle.displayName = "SectionTitle";

export const SectionDescription = React.forwardRef<HTMLParagraphElement, SectionDescriptionProps>(
  function SectionDescription({ className, ...props }, ref) {
    return <p ref={ref} className={cn("maivand-a-section-description", className)} {...props} />;
  },
);
SectionDescription.displayName = "SectionDescription";

export const SectionContent = React.forwardRef<HTMLDivElement, SectionContentProps>(
  function SectionContent({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-section-content", className)} {...props} />;
  },
);
SectionContent.displayName = "SectionContent";

export const SectionFooter = React.forwardRef<HTMLDivElement, SectionFooterProps>(
  function SectionFooter({ className, ...props }, ref) {
    return <div ref={ref} className={cn("maivand-a-section-footer", className)} {...props} />;
  },
);
SectionFooter.displayName = "SectionFooter";

export const Section = Object.assign(SectionRoot, {
  Header: SectionHeader,
  Title: SectionTitle,
  Description: SectionDescription,
  Content: SectionContent,
  Footer: SectionFooter,
});
