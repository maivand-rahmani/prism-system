import { useState } from "react";

interface FocusHandlers<TFocus, TBlur> {
  onFocus?: ((event: TFocus) => void) | null | undefined;
  onBlur?: ((event: TBlur) => void) | null | undefined;
}

/** Track focus from a hardware keyboard or switch and keep the caller's handlers. */
export function useFocus<TFocus, TBlur>({ onFocus, onBlur }: FocusHandlers<TFocus, TBlur>) {
  const [focused, setFocused] = useState(false);
  return {
    focused,
    focusProps: {
      onFocus: (event: TFocus) => {
        setFocused(true);
        onFocus?.(event);
      },
      onBlur: (event: TBlur) => {
        setFocused(false);
        onBlur?.(event);
      },
    },
  };
}
