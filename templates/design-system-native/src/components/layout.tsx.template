import {
  createStyles,
  usePrismTheme,
  type NativeAspectRatioProps,
  type NativeCenterProps,
  type NativeClusterProps,
  type NativeContainerProps,
  type NativeSectionPartProps,
  type NativeSectionProps,
  type NativeSectionTextProps,
  type NativeSeparatorProps,
  type NativeStackProps,
} from "@prism-system/native-core";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { typeStyle } from "../internal/typography.js";

export type ContainerProps = NativeContainerProps;
export type StackProps = NativeStackProps;
export type CenterProps = NativeCenterProps;
export type ClusterProps = NativeClusterProps;
export type AspectRatioProps = NativeAspectRatioProps;
export type SeparatorProps = NativeSeparatorProps;
export type SectionProps = NativeSectionProps;
export type SectionPartProps = NativeSectionPartProps;
export type SectionTextProps = NativeSectionTextProps;

const useStyles = createStyles(({ colors, tokens, direction }) => ({
  container: {
    direction,
    width: "100%",
    maxWidth: tokens.containers.content,
    alignSelf: "center",
  },
  vertical: { direction, gap: tokens.spacing.semantic.stack },
  horizontal: {
    direction,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.semantic.inline,
  },
  center: {
    direction,
    width: "100%",
    maxWidth: tokens.containers.narrow,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.semantic.inset,
  },
  cluster: {
    direction,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: tokens.spacing.semantic.inline,
    rowGap: tokens.spacing.scale[2],
  },
  separator: { height: 1, alignSelf: "stretch", backgroundColor: colors.border.default },
  verticalSeparator: {
    width: 1,
    minHeight: tokens.spacing.scale[6],
    alignSelf: "stretch",
    backgroundColor: colors.border.default,
  },
  section: { direction, gap: tokens.spacing.semantic.inset },
  sectionHeader: { gap: tokens.spacing.scale[1], maxWidth: tokens.containers.narrow },
  sectionContent: { gap: tokens.spacing.semantic.stack },
  sectionFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: tokens.spacing.scale[2],
    paddingTop: tokens.spacing.semantic.stack,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
  },
}));

/** Side padding is at least the system inset and never under a display cutout. */
export function Container({ style, ...props }: ContainerProps) {
  const styles = useStyles();
  const inset = usePrismTheme().tokens.spacing.semantic.inset;
  const { left, right } = useSafeAreaInsets();
  return (
    <View
      {...props}
      style={[
        styles.container,
        { paddingLeft: Math.max(inset, left), paddingRight: Math.max(inset, right) },
        style,
      ]}
    />
  );
}

export function Stack({ direction = "vertical", wrap = false, style, ...props }: StackProps) {
  const styles = useStyles();
  return <View {...props} style={[styles[direction], wrap && { flexWrap: "wrap" }, style]} />;
}

export function Center({ style, ...props }: CenterProps) {
  return <View {...props} style={[useStyles().center, style]} />;
}

export function Cluster({ style, ...props }: ClusterProps) {
  return <View {...props} style={[useStyles().cluster, style]} />;
}

export function AspectRatio({ ratio = 1, style, ...props }: AspectRatioProps) {
  const { direction } = usePrismTheme();
  return (
    <View
      {...props}
      style={[{ direction, width: "100%", aspectRatio: ratio, overflow: "hidden" }, style]}
    />
  );
}

export function Separator({
  orientation = "horizontal",
  decorative = true,
  style,
  ...props
}: SeparatorProps) {
  const styles = useStyles();
  return (
    <View
      {...(decorative ? { "aria-hidden": true } : { role: "separator" as const })}
      {...props}
      style={[orientation === "vertical" ? styles.verticalSeparator : styles.separator, style]}
    />
  );
}

function SectionRoot({ style, ...props }: SectionProps) {
  return <View {...props} style={[useStyles().section, style]} />;
}

function SectionHeader({ style, ...props }: SectionPartProps) {
  return <View {...props} style={[useStyles().sectionHeader, style]} />;
}

function SectionTitle({ style, ...props }: SectionTextProps) {
  const theme = usePrismTheme();
  return (
    <Text
      accessibilityRole="header"
      {...props}
      style={[
        typeStyle(theme, {
          family: "display",
          size: "2xl",
          weight: "bold",
          leading: "tight",
          tracking: "tight",
        }),
        style,
      ]}
    />
  );
}

function SectionDescription({ style, ...props }: SectionTextProps) {
  const theme = usePrismTheme();
  return (
    <Text {...props} style={[typeStyle(theme, { color: theme.colors.text.secondary }), style]} />
  );
}

function SectionContent({ style, ...props }: SectionPartProps) {
  return <View {...props} style={[useStyles().sectionContent, style]} />;
}

function SectionFooter({ style, ...props }: SectionPartProps) {
  return <View {...props} style={[useStyles().sectionFooter, style]} />;
}

export const Section = Object.assign(SectionRoot, {
  Header: SectionHeader,
  Title: SectionTitle,
  Description: SectionDescription,
  Content: SectionContent,
  Footer: SectionFooter,
});
