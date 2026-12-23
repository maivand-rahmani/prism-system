import type { TextareaSharedProps } from "@prism-system/contract";
import type { ComponentPropsWithoutRef } from "react";
import type { Size } from "../types/common.js";

export type TextareaSize = Size;

/**
 * `size` is the control size, not the native attribute, and `invalid` sets
 * `aria-invalid`. Implementations may ignore `autoResize` when they cannot
 * resize without measuring.
 */
export type TextareaOwnProps = TextareaSharedProps;

/**
 * Textarea is a single, multiline text control.
 *
 * Accessibility expectations: implementations must preserve the native
 * `<textarea>` semantics (labelling, `aria-invalid`, `disabled`, and form
 * participation) and must not replace the element with a non-editable node.
 */
export type TextareaProps = TextareaOwnProps & ComponentPropsWithoutRef<"textarea">;
