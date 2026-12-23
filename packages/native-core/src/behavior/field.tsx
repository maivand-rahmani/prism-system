import type { FieldStateProps } from "@prism-system/contract";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** Visible texts of a field that its control has to repeat to a screen reader. */
export type FieldText = "label" | "description" | "error";

interface FieldContextValue extends Required<FieldStateProps> {
  texts: Partial<Record<FieldText, string>>;
  setText: (part: FieldText, text: string | null) => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FieldProviderProps extends FieldStateProps {
  children?: ReactNode;
}

/**
 * Connects a label, help text, and error to one control.
 *
 * The web does this with DOM ids. React Native has `accessibilityLabelledBy` on
 * Android only, so the texts themselves travel through context and work the
 * same way on both platforms.
 */
export function FieldProvider({
  disabled = false,
  required = false,
  invalid = false,
  children,
}: FieldProviderProps) {
  const [texts, setTexts] = useState<FieldContextValue["texts"]>({});
  const setText = useCallback((part: FieldText, text: string | null) => {
    setTexts((current) =>
      current[part] === (text ?? undefined) ? current : { ...current, [part]: text ?? undefined },
    );
  }, []);
  const value = useMemo(
    () => ({ disabled, required, invalid, texts, setText }),
    [disabled, required, invalid, texts, setText],
  );
  return <FieldContext.Provider value={value}>{children}</FieldContext.Provider>;
}

/** State of the surrounding field, or `null` outside one. */
export function useField(): Required<FieldStateProps> | null {
  return useContext(FieldContext);
}

/** Publish a visible text of the surrounding field while the caller is mounted. */
export function useFieldText(part: FieldText, text: string): void {
  const setText = useContext(FieldContext)?.setText;
  useEffect(() => {
    if (!setText) return;
    setText(part, text === "" ? null : text);
    return () => setText(part, null);
  }, [setText, part, text]);
}

export interface FieldControlOptions extends FieldStateProps {
  accessibilityLabel?: string | undefined;
  accessibilityHint?: string | undefined;
}

export interface FieldControlState extends Required<FieldStateProps> {
  accessibilityLabel: string | undefined;
  accessibilityHint: string | undefined;
}

/**
 * Resolve a control's state and accessible texts. Every Prism control calls it,
 * and so can a project-owned one, to work inside `FormField` without extra props.
 *
 * The field can only add a state: a control disabled on its own stays disabled.
 * React Native has no `invalid` state for assistive technology, so the error
 * text comes first in the hint.
 */
export function useFieldControl(options: FieldControlOptions = {}): FieldControlState {
  const field = useContext(FieldContext);
  const invalid = Boolean(options.invalid || field?.invalid);
  const hint = [options.accessibilityHint, invalid && field?.texts.error, field?.texts.description]
    .filter(Boolean)
    .join(". ");
  return {
    disabled: Boolean(options.disabled || field?.disabled),
    required: Boolean(options.required || field?.required),
    invalid,
    accessibilityLabel: options.accessibilityLabel ?? field?.texts.label,
    accessibilityHint: hint === "" ? undefined : hint,
  };
}
