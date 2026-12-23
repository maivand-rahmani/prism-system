import type { InputSharedProps } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";
import type { Size } from "../types/common.js";

export type InputSize = Size;

/** `invalid` sets `aria-invalid`. */
export type InputOwnProps = InputSharedProps;

/**
 * Note: the native `size` attribute (a number) is intentionally omitted so the
 * contract's `size` refers to the control size only.
 */
export type InputProps = InputOwnProps & Omit<ComponentPropsWithoutRef<"input">, "size">;
