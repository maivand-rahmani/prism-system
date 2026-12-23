"use client";

import * as React from "react";
import {
  cn,
  type AvatarFallbackProps as CoreAvatarFallbackProps,
  type AvatarImageProps as CoreAvatarImageProps,
  type AvatarProps as CoreAvatarProps,
} from "@prism-system/ui-core";

export type AvatarProps = CoreAvatarProps;
export type AvatarImageProps = CoreAvatarImageProps;
export type AvatarFallbackProps = CoreAvatarFallbackProps;

type AvatarStatus = "loading" | "loaded" | "error";

interface AvatarContextValue {
  status: AvatarStatus;
  setStatus: (status: AvatarStatus) => void;
}

const AvatarContext = React.createContext<AvatarContextValue | null>(null);

const AvatarRoot = React.forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { className, children, ...props },
  ref,
) {
  const [status, setStatus] = React.useState<AvatarStatus>("loading");
  const value = React.useMemo<AvatarContextValue>(() => ({ status, setStatus }), [status]);
  return (
    <AvatarContext.Provider value={value}>
      <span
        ref={ref}
        // A bare span cannot carry a name; a named avatar is one image.
        role={props["aria-label"] || props["aria-labelledby"] ? "img" : undefined}
        data-status={status}
        className={cn("maivand-a-ui", "maivand-a-avatar", className)}
        {...props}
      >
        {children}
      </span>
    </AvatarContext.Provider>
  );
});
AvatarRoot.displayName = "Avatar";

export const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(
  function AvatarImage({ alt, className, onError, onLoad, ...props }, ref) {
    const context = React.useContext(AvatarContext);
    const setStatus = context?.setStatus;
    const imageRef = React.useRef<HTMLImageElement | null>(null);

    const assignRef = React.useCallback(
      (node: HTMLImageElement | null) => {
        imageRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // Hydrated markup can already hold a decoded image: a cached source fires no
    // load event, so reconcile the existing state once on mount.
    React.useEffect(() => {
      const image = imageRef.current;
      if (!image || !image.complete) return;
      setStatus?.(image.naturalWidth > 0 ? "loaded" : "error");
    }, [setStatus]);

    const status = context?.status;

    return (
      <img
        ref={assignRef}
        alt={alt}
        aria-hidden={status === "loading" || status === "error" ? true : undefined}
        className={cn("maivand-a-avatar-image", className)}
        onLoad={(event) => {
          setStatus?.("loaded");
          onLoad?.(event);
        }}
        onError={(event) => {
          setStatus?.("error");
          onError?.(event);
        }}
        {...props}
      />
    );
  },
);
AvatarImage.displayName = "AvatarImage";

export const AvatarFallback = React.forwardRef<HTMLSpanElement, AvatarFallbackProps>(
  function AvatarFallback({ className, ...props }, ref) {
    const context = React.useContext(AvatarContext);
    return (
      <span
        ref={ref}
        aria-hidden={context?.status === "loaded" ? true : undefined}
        className={cn("maivand-a-avatar-fallback", className)}
        {...props}
      />
    );
  },
);
AvatarFallback.displayName = "AvatarFallback";

export const Avatar = Object.assign(AvatarRoot, {
  Image: AvatarImage,
  Fallback: AvatarFallback,
});
