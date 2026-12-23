import {
  Alert,
  Badge,
  Button,
  Cluster,
  EmptyState,
  Progress,
  Skeleton,
  Spinner,
  Stack,
} from "@prism-system/ui-system-plr-native";
import { useState } from "react";

import { Example } from "../Example";

const ALERTS = [
  ["info", "Backup runs at night"],
  ["success", "Everything is saved"],
  ["warning", "Two days have no entry"],
  ["danger", "The day was not saved"],
] as const;
const BADGES = ["default", "secondary", "outline", "info", "success", "warning", "danger"] as const;

export function FeedbackScreen() {
  const [value, setValue] = useState(30);
  return (
    <>
      <Example shows={["Alert"]}>
        <Stack>
          {ALERTS.map(([variant, title]) => (
            <Alert key={variant} variant={variant}>
              <Alert.Title>{title}</Alert.Title>
              <Alert.Description>The mark and the text do not depend on color.</Alert.Description>
            </Alert>
          ))}
        </Stack>
      </Example>
      <Example shows={["Badge"]}>
        <Cluster>
          {BADGES.map((variant) => (
            <Badge key={variant} variant={variant} dot>
              {variant.replace(/^./, (letter) => letter.toUpperCase())}
            </Badge>
          ))}
        </Cluster>
      </Example>
      <Example shows={["Progress"]} note={`${value} percent, then unknown`}>
        <Progress accessibilityLabel="Upload" value={value} />
        <Progress accessibilityLabel="Preparing" />
        <Button
          size="sm"
          variant="secondary"
          onPress={() => setValue((current) => (current >= 100 ? 0 : current + 35))}
        >
          Advance
        </Button>
      </Example>
      <Example shows={["Spinner"]}>
        <Cluster>
          <Spinner label="Loading, small" size="sm" />
          <Spinner label="Loading" />
          <Spinner label="Loading, large" size="lg" />
        </Cluster>
      </Example>
      <Example shows={["Skeleton"]}>
        <Stack>
          <Skeleton style={{ height: 28, width: "60%" }} />
          <Skeleton />
          <Skeleton style={{ width: "85%" }} />
        </Stack>
      </Example>
      <Example shows={["EmptyState"]}>
        <EmptyState>
          <EmptyState.Title>No days yet</EmptyState.Title>
          <EmptyState.Description>
            Your first evening entry will appear here.
          </EmptyState.Description>
          <EmptyState.Action>
            <Button>Write today</Button>
          </EmptyState.Action>
        </EmptyState>
      </Example>
    </>
  );
}
