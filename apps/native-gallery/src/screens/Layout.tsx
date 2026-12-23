import { usePrismTheme } from "@prism-system/native-core";
import {
  AspectRatio,
  Avatar,
  Badge,
  Button,
  Card,
  Center,
  Cluster,
  Section,
  Separator,
  Stack,
  Tabs,
  Text,
} from "@prism-system/ui-system-plr-native";
import { View } from "react-native";

import { Example } from "../Example";

const CARDS = ["default", "muted", "outline", "elevated"] as const;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function LayoutScreen() {
  const { colors, tokens } = usePrismTheme();
  return (
    <>
      <Example shows={["Tabs"]} note="The list scrolls sideways when it does not fit">
        <Tabs defaultValue="Mon">
          <Tabs.List accessibilityLabel="Day">
            {DAYS.map((day) => (
              <Tabs.Trigger key={day} value={day} disabled={day === "Sun"}>
                {day}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {DAYS.map((day) => (
            <Tabs.Content key={day} value={day}>
              <Text>{`The plan for ${day}`}</Text>
            </Tabs.Content>
          ))}
        </Tabs>
      </Example>

      <Example shows={["Card"]}>
        {CARDS.map((variant) => (
          <Card key={variant} variant={variant}>
            <Card.Header>
              <Card.Title>{variant.replace(/^./, (letter) => letter.toUpperCase())}</Card.Title>
              <Card.Description>One surface for one subject.</Card.Description>
            </Card.Header>
            <Card.Footer>
              <Button size="sm" variant="secondary">
                Open
              </Button>
            </Card.Footer>
          </Card>
        ))}
      </Example>

      <Example shows={["Stack", "Separator", "Avatar"]}>
        <Stack direction="horizontal">
          <Avatar>
            <Avatar.Fallback accessibilityLabel="Maya Kern">MK</Avatar.Fallback>
          </Avatar>
          <Separator orientation="vertical" />
          <Text>Horizontal items share one gap.</Text>
        </Stack>
        <Separator />
      </Example>

      <Example shows={["Cluster"]}>
        <Cluster>
          {["Health", "Family", "Reading", "Work", "Rest", "Language"].map((label) => (
            <Badge key={label}>{label}</Badge>
          ))}
        </Cluster>
      </Example>

      <Example shows={["AspectRatio", "Center"]}>
        <AspectRatio ratio={16 / 9}>
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              borderRadius: tokens.radius.lg,
              backgroundColor: colors.action.secondary,
            }}
          >
            <Center>
              <Text>16 : 9, centered</Text>
            </Center>
          </View>
        </AspectRatio>
      </Example>

      <Example shows={["Section"]}>
        <Section>
          <Section.Header>
            <Section.Title>This week</Section.Title>
            <Section.Description>A title, its content, and closing actions.</Section.Description>
          </Section.Header>
          <Section.Content>
            <Text>Four days have an entry.</Text>
          </Section.Content>
          <Section.Footer>
            <Button variant="ghost">All weeks</Button>
          </Section.Footer>
        </Section>
      </Example>
    </>
  );
}
