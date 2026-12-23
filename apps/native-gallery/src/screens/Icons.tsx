import {
  ICON_CATEGORIES,
  iconExportName,
  type IconCategory,
  type IconName,
} from "@prism-system/contract";
import { usePrismTheme } from "@prism-system/native-core";
import { Cluster, Heading, Stack, Text } from "@prism-system/ui-system-plr-native";
import * as icons from "@prism-system/ui-system-plr-native/icons";
import { View } from "react-native";

const CATEGORIES = Object.entries(ICON_CATEGORIES) as [IconCategory, readonly IconName[]][];

export function IconsScreen() {
  const { tokens } = usePrismTheme();
  return CATEGORIES.map(([category, names]) => (
    <Stack key={category}>
      <Heading level={4}>{category.replace(/^./, (letter) => letter.toUpperCase())}</Heading>
      <Cluster>
        {names.map((name) => {
          const Icon = icons[iconExportName(name)];
          return (
            <View
              key={name}
              accessible
              accessibilityLabel={name}
              style={{ width: 84, alignItems: "center", gap: tokens.spacing.scale[1] }}
            >
              <Icon size={24} />
              <Text size="xs" tone="muted">
                {name}
              </Text>
            </View>
          );
        })}
      </Cluster>
    </Stack>
  ));
}
