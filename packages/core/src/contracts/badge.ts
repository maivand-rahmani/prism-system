import type { BadgeSharedProps } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";
import type { AsChildProp } from "../types/common.js";

export type { BadgeSize, BadgeVariant } from "@prism-system/contract";

export interface BadgeOwnProps extends BadgeSharedProps, AsChildProp {}

export type BadgeProps = BadgeOwnProps & ComponentPropsWithoutRef<"span">;
