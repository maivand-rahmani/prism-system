import { usePrismTheme } from "@prism-system/native-core";
import { Button, Card, Cluster, Link, Stack, Text } from "@prism-system/ui-system-plr-native";
import { useState } from "react";
import { View } from "react-native";

import { Example } from "../Example";

const VARIANTS = ["primary", "secondary", "outline", "ghost", "destructive", "link"] as const;

function Dot() {
  const { colors } = usePrismTheme();
  return (
    <View
      aria-hidden
      style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.status.warning }}
    />
  );
}

export function ActionsScreen() {
  const [presses, setPresses] = useState(0);
  const [loading, setLoading] = useState(false);
  const count = () => setPresses((value) => value + 1);
  return (
    <>
      <Example shows={["Button"]} note={`Pressed ${presses} times`}>
        <Cluster>
          {VARIANTS.map((variant) => (
            <Button key={variant} variant={variant} onPress={count} testID={`button-${variant}`}>
              {variant.replace(/^./, (letter) => letter.toUpperCase())}
            </Button>
          ))}
        </Cluster>
        <Cluster>
          <Button size="sm" onPress={count}>
            Small
          </Button>
          <Button size="md" onPress={count}>
            Medium
          </Button>
          <Button size="lg" onPress={count}>
            Large
          </Button>
          <Button size="icon" variant="outline" accessibilityLabel="Marker" onPress={count}>
            <Dot />
          </Button>
        </Cluster>
        <Cluster>
          <Button disabled>Disabled</Button>
          <Button
            loading={loading}
            onPress={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1500);
            }}
          >
            Load
          </Button>
          <Button variant="secondary" leftIcon={<Dot />}>
            With an icon
          </Button>
        </Cluster>
        <Button fullWidth variant="outline">
          A long label wraps inside the button instead of being cut when the text is large
        </Button>
      </Example>

      <Example shows={["Link"]}>
        <Text>
          Links work <Link href="https://reactnative.dev">inside a sentence</Link> and open in the
          browser.
        </Text>
      </Example>

      <Example shows={["Card"]} title="Pressable card">
        <Stack>
          <Card variant="interactive" onPress={count} accessibilityLabel="Open Tuesday">
            <Card.Title>Tuesday</Card.Title>
            <Card.Description>The whole card is one button.</Card.Description>
          </Card>
        </Stack>
      </Example>
    </>
  );
}
