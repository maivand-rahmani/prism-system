"use client";

import * as React from "react";
import {
  Slot,
  cn,
  type ToastActionProps,
  type ToastCloseProps,
  type ToastDescriptionProps,
  type ToastProps,
  type ToastProviderProps,
  type ToastTitleProps,
  type ToastViewportProps,
} from "@prism-system/ui-core";

import { CloseIcon } from "../../icons/Close.js";

const DEFAULT_TOAST_DURATION = 5000;

interface ToastContextValue {
  /** Duration used by roots that do not override it. `null` disables timers. */
  defaultDuration: number | null;
  /** Adds an open root to the provider stack; returns its unregister cleanup. */
  register: (id: string, dismiss: () => void) => () => void;
  /** Dismisses the most recently registered open root. */
  dismissLatest: () => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);
const ToastDismissContext = React.createContext<(() => void) | null>(null);

type ButtonRenderComponent = React.ComponentType<
  React.ComponentPropsWithoutRef<"button"> & React.RefAttributes<HTMLButtonElement>
>;

/** Render a native button, or the Radix slot, with the same button props. */
function resolveButtonComponent(asChild: boolean): ButtonRenderComponent {
  return (asChild ? Slot : "button") as React.ElementType as ButtonRenderComponent;
}

export function ToastProvider({ children, duration }: ToastProviderProps) {
  const registrations = React.useRef(new Map<string, () => void>());
  const defaultDuration = duration === undefined ? DEFAULT_TOAST_DURATION : duration;

  const register = React.useCallback((id: string, dismiss: () => void) => {
    registrations.current.set(id, dismiss);
    return () => {
      if (registrations.current.get(id) === dismiss) registrations.current.delete(id);
    };
  }, []);

  const dismissLatest = React.useCallback(() => {
    const stack = Array.from(registrations.current.values());
    stack[stack.length - 1]?.();
  }, []);

  const value = React.useMemo<ToastContextValue>(
    () => ({ defaultDuration, register, dismissLatest }),
    [defaultDuration, register, dismissLatest],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
ToastProvider.displayName = "ToastProvider";

const ToastRoot = React.forwardRef<HTMLLIElement, ToastProps>(function ToastRoot(
  {
    className,
    open: openProp,
    defaultOpen = true,
    onOpenChange,
    duration,
    role = "status",
    children,
    onPointerEnter,
    onPointerLeave,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const toastContext = React.useContext(ToastContext);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  // A controlled parent may choose to stay open after a dismissal request. The
  // guard keeps `onOpenChange(false)` to exactly one call per dismissal and is
  // reset only when the root is explicitly reopened.
  const closeRequestedRef = React.useRef(false);
  const dismiss = React.useCallback(() => {
    if (closeRequestedRef.current) return;
    closeRequestedRef.current = true;
    if (openProp === undefined) setUncontrolledOpen(false);
    onOpenChange?.(false);
  }, [openProp, onOpenChange]);

  React.useEffect(() => {
    if (open) closeRequestedRef.current = false;
  }, [open]);

  // Register with the provider stack so the viewport can dismiss the newest
  // toast on Escape. Registration follows visibility, not React mount, because
  // a closed controlled root renders nothing.
  const toastId = React.useId();
  const dismissRef = React.useRef(dismiss);
  React.useEffect(() => {
    dismissRef.current = dismiss;
  }, [dismiss]);

  const register = toastContext?.register;
  React.useEffect(() => {
    if (!open || register === undefined) return undefined;
    return register(toastId, () => {
      dismissRef.current();
    });
  }, [open, register, toastId]);

  const effectiveDuration =
    duration !== undefined ? duration : (toastContext?.defaultDuration ?? DEFAULT_TOAST_DURATION);

  // Elapsed time is tracked only while the timer effect is active, so pausing
  // on hover or focus keeps the unconsumed portion for the resume.
  const timerStateRef = React.useRef<{ duration: number | null; remaining: number | null }>({
    duration: effectiveDuration,
    remaining: effectiveDuration,
  });
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const paused = hovered || focused;

  React.useEffect(() => {
    const timer = timerStateRef.current;
    if (timer.duration !== effectiveDuration || !open) {
      timer.duration = effectiveDuration;
      timer.remaining = effectiveDuration;
    }
    if (!open || effectiveDuration === null || paused) return undefined;

    const remaining = timer.remaining;
    if (remaining === null) return undefined;

    const startedAt = Date.now();
    const timeout = window.setTimeout(() => {
      dismissRef.current();
    }, remaining);

    return () => {
      window.clearTimeout(timeout);
      timer.remaining = Math.max(0, remaining - (Date.now() - startedAt));
    };
  }, [open, paused, effectiveDuration]);

  if (!open) return null;

  return (
    <ToastDismissContext.Provider value={dismiss}>
      <li
        ref={ref}
        role={role}
        data-state="open"
        className={cn("maivand-a-ui", "maivand-a-toast", className)}
        {...props}
        onPointerEnter={(event) => {
          setHovered(true);
          onPointerEnter?.(event);
        }}
        onPointerLeave={(event) => {
          setHovered(false);
          onPointerLeave?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          const nextTarget = event.relatedTarget;
          if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
            setFocused(false);
          }
          onBlur?.(event);
        }}
      >
        {children}
      </li>
    </ToastDismissContext.Provider>
  );
});
ToastRoot.displayName = "Toast";

export const ToastViewport = React.forwardRef<HTMLOListElement, ToastViewportProps>(
  function ToastViewport({ className, onKeyDown, "aria-label": ariaLabel, ...props }, ref) {
    const toastContext = React.useContext(ToastContext);
    return (
      <ol
        ref={ref}
        // Toasts are live regions, not list items, so the container is a region.
        role="region"
        aria-label={ariaLabel ?? "Notifications"}
        className={cn("maivand-a-ui", "maivand-a-toast-viewport", className)}
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Escape") return;
          toastContext?.dismissLatest();
        }}
      />
    );
  },
);
ToastViewport.displayName = "ToastViewport";

export const ToastTitle = React.forwardRef<HTMLHeadingElement, ToastTitleProps>(function ToastTitle(
  { className, ...props },
  ref,
) {
  return <h5 ref={ref} className={cn("maivand-a-toast-title", className)} {...props} />;
});
ToastTitle.displayName = "ToastTitle";

export const ToastDescription = React.forwardRef<HTMLParagraphElement, ToastDescriptionProps>(
  function ToastDescription({ className, ...props }, ref) {
    return <p ref={ref} className={cn("maivand-a-toast-description", className)} {...props} />;
  },
);
ToastDescription.displayName = "ToastDescription";

export const ToastAction = React.forwardRef<HTMLButtonElement, ToastActionProps>(
  function ToastAction({ className, asChild = false, altText, children, ...props }, ref) {
    const Comp = resolveButtonComponent(asChild);
    return (
      <Comp
        ref={ref}
        {...(asChild ? {} : { type: "button" })}
        aria-label={altText}
        className={cn("maivand-a-toast-action", className)}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
ToastAction.displayName = "ToastAction";

export const ToastClose = React.forwardRef<HTMLButtonElement, ToastCloseProps>(function ToastClose(
  {
    className,
    asChild = false,
    children,
    onClick,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...props
  },
  ref,
) {
  const dismiss = React.useContext(ToastDismissContext);
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    dismiss?.();
  };
  const Comp = resolveButtonComponent(asChild);
  const hasAccessibleName =
    children != null || ariaLabel !== undefined || ariaLabelledBy !== undefined;

  return (
    <Comp
      ref={ref}
      {...(asChild ? {} : { type: "button" })}
      aria-label={hasAccessibleName ? ariaLabel : "Dismiss notification"}
      aria-labelledby={ariaLabelledBy}
      className={cn("maivand-a-toast-close", className)}
      {...props}
      onClick={handleClick}
    >
      {children ?? <CloseIcon className="maivand-a-toast-close-icon" />}
    </Comp>
  );
});
ToastClose.displayName = "ToastClose";

export const Toast = Object.assign(ToastRoot, {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
});
