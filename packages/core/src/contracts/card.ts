import type { CardSharedProps } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";
import type { AsChildProp } from "../types/common.js";

export type { CardPadding, CardVariant } from "@prism-system/contract";

export interface CardOwnProps extends CardSharedProps, AsChildProp {}

/**
 * Card is a compound component. Implementations must attach the sub-components
 * below as static members of the root component, e.g. `Card.Header`.
 */
export type CardProps = CardOwnProps & ComponentPropsWithoutRef<"div">;
export type CardHeaderProps = ComponentPropsWithoutRef<"div">;
export type CardTitleProps = ComponentPropsWithoutRef<"h3">;
export type CardDescriptionProps = ComponentPropsWithoutRef<"p">;
export type CardContentProps = ComponentPropsWithoutRef<"div">;
export type CardFooterProps = ComponentPropsWithoutRef<"div">;
