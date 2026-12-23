import type { ComponentName } from "@prism-system/contract";
import { usePrismTheme } from "@prism-system/native-core";
import { Heading, Text } from "@prism-system/ui-system-plr-native";
import type { ReactNode } from "react";
import { View } from "react-native";

/** One specimen: the contract names it shows and the live components. */
export function Example({
  shows,
  title,
  note,
  children,
}: {
  shows: readonly ComponentName[];
  title?: string;
  note?: string;
  children: ReactNode;
}) {
  const { tokens } = usePrismTheme();
  return (
    <View style={{ gap: tokens.spacing.scale[3] }}>
      <View>
        <Heading level={4}>{title ?? shows.join(", ")}</Heading>
        {note ? (
          <Text size="sm" tone="secondary">
            {note}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
