import type { ButtonSharedProps } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";
import type { AsChildProp } from "../types/common.js";

export type { ButtonSize, ButtonVariant } from "@prism-system/contract";

export interface ButtonOwnProps extends ButtonSharedProps, AsChildProp {}

export type ButtonProps = ButtonOwnProps & ComponentPropsWithoutRef<"button">;
