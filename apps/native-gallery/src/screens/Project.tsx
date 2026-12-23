import {
  WeekStreakExample,
  WeekStreakSelectableExample,
} from "@prism-examples/habit-kit/src/week-streak/week-streak.example";
import { Heading, Stack, Text } from "@prism-system/ui-system-plr-native";

/** `WeekStreak` lives in its own project and follows the active theme by itself. */
export function ProjectScreen() {
  return (
    <>
      <Text>
        WeekStreak belongs to one product. It is declared in that product, not in the system, and
        reads the same tokens.
      </Text>
      <Stack>
        <Heading level={4}>Overview</Heading>
        <WeekStreakExample />
      </Stack>
      <Stack>
        <Heading level={4}>Pressable days</Heading>
        <WeekStreakSelectableExample />
      </Stack>
    </>
  );
}
