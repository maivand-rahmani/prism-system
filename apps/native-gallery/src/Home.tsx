import { usePrismTheme } from "@prism-system/native-core";
import {
  Badge,
  Card,
  Cluster,
  FormField,
  Heading,
  Section,
  Separator,
  Stack,
  Switch,
  Tabs,
  Text,
} from "@prism-system/ui-system-plr-native";
import { useWindowDimensions } from "react-native";

import { ScreenFrame } from "./ScreenFrame";
import { SCREENS, type ScreenId } from "./screens";
import { SYSTEM, type GallerySettings } from "./settings";

interface HomeProps {
  settings: GallerySettings;
  onSettingsChange: (settings: GallerySettings) => void;
  onOpen: (screen: ScreenId) => void;
}

export function Home({ settings, onSettingsChange, onOpen }: HomeProps) {
  const { reducedMotion } = usePrismTheme();
  const { fontScale } = useWindowDimensions();
  const { definition } = SYSTEM;
  return (
    <ScreenFrame>
      <Stack>
        <Heading level={1}>{definition.name}</Heading>
        <Text>Every component below is a native view with tokens shared with the web.</Text>
        <Cluster>
          <Badge variant="info">{`v${definition.version}`}</Badge>
          <Badge>{`${Object.keys(definition.components).length} components`}</Badge>
          <Badge variant="outline">{`Text ×${fontScale.toFixed(2)}`}</Badge>
          {reducedMotion ? <Badge variant="outline">Reduced motion</Badge> : null}
        </Cluster>
      </Stack>

      <Card>
        <FormField>
          <FormField.Label>Theme</FormField.Label>
          <Tabs
            value={settings.scheme}
            onValueChange={(scheme) =>
              onSettingsChange({ ...settings, scheme: scheme as GallerySettings["scheme"] })
            }
          >
            <Tabs.List accessibilityLabel="Theme">
              <Tabs.Trigger value="system">System</Tabs.Trigger>
              <Tabs.Trigger value="light">Light</Tabs.Trigger>
              <Tabs.Trigger value="dark">Dark</Tabs.Trigger>
            </Tabs.List>
          </Tabs>
        </FormField>
        <Separator />
        <Switch
          checked={settings.direction === "rtl"}
          onCheckedChange={(rtl) =>
            onSettingsChange({ ...settings, direction: rtl ? "rtl" : "ltr" })
          }
        >
          Right to left
        </Switch>
      </Card>

      <Section>
        <Section.Header>
          <Section.Title>Components</Section.Title>
        </Section.Header>
        <Section.Content>
          {SCREENS.map(({ id, title, summary }) => (
            <Card
              key={id}
              variant="interactive"
              testID={`open-${id}`}
              accessibilityLabel={title}
              accessibilityHint={summary}
              onPress={() => onOpen(id)}
            >
              <Card.Header>
                <Card.Title>{title}</Card.Title>
                <Card.Description>{summary}</Card.Description>
              </Card.Header>
            </Card>
          ))}
        </Section.Content>
      </Section>
    </ScreenFrame>
  );
}
