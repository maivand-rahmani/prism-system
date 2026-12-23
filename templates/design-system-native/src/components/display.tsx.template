import {
  createStyles,
  usePrismTheme,
  type NativeAvatarFallbackProps,
  type NativeAvatarImageProps,
  type NativeAvatarProps,
  type NativeEmptyStateActionProps,
  type NativeEmptyStateDescriptionProps,
  type NativeEmptyStateProps,
  type NativeEmptyStateTitleProps,
} from "@prism-system/native-core";
import { useState } from "react";
import { Image, Text, View } from "react-native";

import { createRequiredContext } from "../internal/required-context.js";
import { typeStyle } from "../internal/typography.js";

export type AvatarProps = NativeAvatarProps;
export type AvatarImageProps = NativeAvatarImageProps;
export type AvatarFallbackProps = NativeAvatarFallbackProps;
export type EmptyStateProps = NativeEmptyStateProps;
export type EmptyStateTitleProps = NativeEmptyStateTitleProps;
export type EmptyStateDescriptionProps = NativeEmptyStateDescriptionProps;
export type EmptyStateActionProps = NativeEmptyStateActionProps;

const AVATAR_SIZE = 44;

type ImageStatus = "none" | "loading" | "loaded" | "failed";
const [AvatarProvider, useAvatar] = createRequiredContext<{
  status: ImageStatus;
  setStatus: (status: ImageStatus) => void;
}>("Avatar parts must be used inside Avatar.");

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: tokens.radius.full,
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.action.secondary,
  },
  image: { position: "absolute", top: 0, bottom: 0, start: 0, end: 0 },
  empty: {
    direction,
    alignItems: "center",
    gap: tokens.spacing.scale[2],
    padding: tokens.spacing.scale[6],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border.strong,
  },
  centered: { textAlign: "center" },
  action: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: tokens.spacing.scale[2],
    marginTop: tokens.spacing.scale[2],
  },
}));

function AvatarRoot({ style, ...props }: AvatarProps) {
  const [status, setStatus] = useState<ImageStatus>("none");
  return (
    <AvatarProvider value={{ status, setStatus }}>
      <View {...props} style={[useStyles().avatar, style]} />
    </AvatarProvider>
  );
}

/** Hidden after a failed load, so the fallback takes its place. */
function AvatarImage({ alt, onLoad, onLoadStart, onError, ...props }: AvatarImageProps) {
  const styles = useStyles();
  const { status, setStatus } = useAvatar();
  if (status === "failed") return null;
  return (
    <Image
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt}
      {...props}
      onLoadStart={() => {
        setStatus("loading");
        onLoadStart?.();
      }}
      onLoad={(event) => {
        setStatus("loaded");
        onLoad?.(event);
      }}
      onError={(event) => {
        setStatus("failed");
        onError?.(event);
      }}
      style={styles.image}
    />
  );
}

/** Initials mean little when read aloud; pass the full name as `accessibilityLabel`. */
function AvatarFallback({ children, style, ...props }: AvatarFallbackProps) {
  const theme = usePrismTheme();
  const { status } = useAvatar();
  if (status === "loaded") return null;
  return (
    <Text
      {...props}
      // The circle has a fixed size, so its initials stop growing before they are cut.
      maxFontSizeMultiplier={1.4}
      style={[
        typeStyle(theme, {
          size: "sm",
          weight: "semibold",
          color: theme.colors.action.secondaryText,
        }),
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export const Avatar = Object.assign(AvatarRoot, {
  Image: AvatarImage,
  Fallback: AvatarFallback,
});

function EmptyStateRoot({ style, ...props }: EmptyStateProps) {
  return <View {...props} style={[useStyles().empty, style]} />;
}

function EmptyStateTitle({ style, ...props }: EmptyStateTitleProps) {
  const theme = usePrismTheme();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[
        typeStyle(theme, { family: "display", size: "xl", weight: "semibold", leading: "tight" }),
        useStyles().centered,
        style,
      ]}
    />
  );
}

function EmptyStateDescription({ style, ...props }: EmptyStateDescriptionProps) {
  const theme = usePrismTheme();
  return (
    <Text
      {...props}
      style={[
        typeStyle(theme, { size: "sm", color: theme.colors.text.secondary }),
        useStyles().centered,
        style,
      ]}
    />
  );
}

function EmptyStateAction({ style, ...props }: EmptyStateActionProps) {
  return <View {...props} style={[useStyles().action, style]} />;
}

export const EmptyState = Object.assign(EmptyStateRoot, {
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Action: EmptyStateAction,
});
