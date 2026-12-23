import * as React from "react";
import { usePrismTheme } from "@prism-system/native-core";
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  View,
  type TextInputInstance,
} from "react-native";
import {
  Alert,
  Button,
  Card,
  Cluster,
  Container,
  Dialog,
  FormField,
  Heading,
  Input,
  RadioGroup,
  Select,
  Skeleton,
  Stack,
  Switch,
  Text,
} from "prism:system";

export interface SettingsValues {
  name: string;
  language: string;
  weekStart: string;
  reminders: boolean;
  weeklyReport: boolean;
}

export interface SettingsOption {
  value: string;
  label: string;
}

export const settingsLabels = {
  title: "Settings",
  profile: "Profile",
  name: "Name",
  nameHint: "Shown to people you share a plan with.",
  nameError: "Enter a name.",
  region: "Language and week",
  language: "Language",
  weekStart: "The week starts on",
  notifications: "Notifications",
  reminders: "Reminders",
  remindersHint: "One evening message when the day is still open.",
  weeklyReport: "Weekly report",
  weeklyReportHint: "A summary by email every Monday.",
  loading: "Loading the settings…",
  loadFailedTitle: "The settings did not load",
  loadFailedDescription: "Nothing was changed. Check the connection and try again.",
  retry: "Try again",
  unsaved: "You have unsaved changes",
  save: "Save",
  discard: "Discard",
  saved: "The settings are saved",
  saveFailedTitle: "The changes were not saved",
  saveFailedDescription: "They are still on this page. Try to save again.",
  discardTitle: "Discard the changes?",
  discardDescription: "The settings return to the last saved version.",
  keep: "Keep editing",
};
export type SettingsLabels = typeof settingsLabels;

/** What the product knows about the saved settings right now. */
export type SettingsSource =
  { status: "loading" } | { status: "error" } | { status: "ready"; values: SettingsValues };

type SaveStatus = "idle" | "saving" | "failed" | "saved";

/** Fills a screen whose safe areas and keyboard the product already handles. */
export function Settings({
  source,
  languages,
  weekStarts,
  onSave,
  onRetry,
  initialSaveStatus = "idle",
  labels = settingsLabels,
}: {
  source: SettingsSource;
  languages: SettingsOption[];
  weekStarts: SettingsOption[];
  /** Resolve when the server has accepted the values, reject to keep the draft. */
  onSave: (values: SettingsValues) => Promise<void>;
  onRetry: () => void;
  initialSaveStatus?: SaveStatus;
  labels?: SettingsLabels;
}) {
  if (source.status === "ready") {
    return (
      <SettingsForm
        initialValues={source.values}
        languages={languages}
        weekStarts={weekStarts}
        onSave={onSave}
        initialSaveStatus={initialSaveStatus}
        labels={labels}
      />
    );
  }
  return (
    <Container>
      <Stack>
        <Heading level={1}>{labels.title}</Heading>
        {source.status === "loading" ? (
          <Stack aria-busy>
            <Text accessibilityLiveRegion="polite">{labels.loading}</Text>
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </Stack>
        ) : (
          <>
            <Alert variant="danger" role="alert">
              <Alert.Title>{labels.loadFailedTitle}</Alert.Title>
              <Alert.Description>{labels.loadFailedDescription}</Alert.Description>
            </Alert>
            <Button onPress={onRetry}>{labels.retry}</Button>
          </>
        )}
      </Stack>
    </Container>
  );
}

function SettingsForm({
  initialValues,
  languages,
  weekStarts,
  onSave,
  initialSaveStatus,
  labels,
}: {
  initialValues: SettingsValues;
  languages: SettingsOption[];
  weekStarts: SettingsOption[];
  onSave: (values: SettingsValues) => Promise<void>;
  initialSaveStatus: SaveStatus;
  labels: SettingsLabels;
}) {
  const { spacing } = usePrismTheme().tokens;
  const name = React.useRef<TextInputInstance>(null);
  const [saved, setSaved] = React.useState(initialValues);
  const [draft, setDraft] = React.useState(initialValues);
  const [status, setStatus] = React.useState<SaveStatus>(initialSaveStatus);
  const [nameMissing, setNameMissing] = React.useState(false);

  const changed = (Object.keys(saved) as (keyof SettingsValues)[]).some(
    (key) => draft[key] !== saved[key],
  );
  const update = (change: Partial<SettingsValues>) => {
    setDraft((current) => ({ ...current, ...change }));
    if (status === "saved") setStatus("idle");
  };

  // Android announces the alert by itself; iOS has no live regions.
  const announce = (text: string) => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
  };

  async function save() {
    const missing = draft.name.trim() === "";
    setNameMissing(missing);
    if (missing) {
      name.current?.focus();
      return;
    }
    setStatus("saving");
    try {
      await onSave(draft);
      setSaved(draft);
      setStatus("saved");
      announce(labels.saved);
    } catch {
      setStatus("failed");
      announce(labels.saveFailedTitle);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: spacing.semantic.section }}
        keyboardShouldPersistTaps="handled"
      >
        <Container>
          <Stack>
            <Heading level={1}>{labels.title}</Heading>
            <Section title={labels.profile}>
              <FormField required invalid={nameMissing}>
                <FormField.Label>{labels.name}</FormField.Label>
                <FormField.Control>
                  <Input
                    ref={name}
                    autoComplete="name"
                    textContentType="name"
                    value={draft.name}
                    onChangeText={(value) => update({ name: value })}
                  />
                </FormField.Control>
                <FormField.Description>{labels.nameHint}</FormField.Description>
                <FormField.Error>{labels.nameError}</FormField.Error>
              </FormField>
            </Section>

            <Section title={labels.region}>
              <FormField>
                <FormField.Label>{labels.language}</FormField.Label>
                <FormField.Control>
                  <Select value={draft.language} onValueChange={(language) => update({ language })}>
                    <Select.Trigger />
                    <Select.Content title={labels.language}>
                      {languages.map((option) => (
                        <Select.Item key={option.value} value={option.value}>
                          {option.label}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                </FormField.Control>
              </FormField>
              <FormField>
                <FormField.Label>{labels.weekStart}</FormField.Label>
                <FormField.Control>
                  <RadioGroup
                    value={draft.weekStart}
                    onValueChange={(weekStart) => update({ weekStart })}
                  >
                    {weekStarts.map((option) => (
                      <RadioGroup.Item key={option.value} value={option.value}>
                        {option.label}
                      </RadioGroup.Item>
                    ))}
                  </RadioGroup>
                </FormField.Control>
              </FormField>
            </Section>

            <Section title={labels.notifications}>
              <SwitchField
                label={labels.reminders}
                hint={labels.remindersHint}
                checked={draft.reminders}
                onChange={(reminders) => update({ reminders })}
              />
              <SwitchField
                label={labels.weeklyReport}
                hint={labels.weeklyReportHint}
                checked={draft.weeklyReport}
                onChange={(weeklyReport) => update({ weeklyReport })}
              />
            </Section>
          </Stack>
        </Container>
      </ScrollView>

      <Container>
        {status === "saved" && !changed && (
          <Alert variant="success">
            <Alert.Title>{labels.saved}</Alert.Title>
          </Alert>
        )}
        {changed && (
          <SaveBar
            status={status}
            onSave={save}
            onDiscard={() => {
              setDraft(saved);
              setNameMissing(false);
              setStatus("idle");
            }}
            labels={labels}
          />
        )}
      </Container>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <Card.Header>
        <Heading level={2}>{title}</Heading>
      </Card.Header>
      <Card.Content>
        <Stack>{children}</Stack>
      </Card.Content>
    </Card>
  );
}

function SwitchField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <FormField>
      <FormField.Control>
        <Switch checked={checked} onCheckedChange={onChange}>
          {label}
        </Switch>
      </FormField.Control>
      <FormField.Description>{hint}</FormField.Description>
    </FormField>
  );
}

/** The single place to save or discard. It stays below the scrolling sections. */
function SaveBar({
  status,
  onSave,
  onDiscard,
  labels,
}: {
  status: SaveStatus;
  onSave: () => void;
  onDiscard: () => void;
  labels: SettingsLabels;
}) {
  const saving = status === "saving";
  const [asking, setAsking] = React.useState(false);
  return (
    <Card variant="elevated" padding="sm">
      <Stack>
        {status === "failed" && (
          <Alert variant="danger" role="alert">
            <Alert.Title>{labels.saveFailedTitle}</Alert.Title>
            <Alert.Description>{labels.saveFailedDescription}</Alert.Description>
          </Alert>
        )}
        <Text accessibilityLiveRegion="polite">{labels.unsaved}</Text>
        <Cluster>
          <Dialog open={asking} onOpenChange={setAsking}>
            <Dialog.Trigger disabled={saving}>{labels.discard}</Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>{labels.discardTitle}</Dialog.Title>
                <Dialog.Description>{labels.discardDescription}</Dialog.Description>
              </Dialog.Header>
              <Dialog.Footer>
                <Dialog.Close>{labels.keep}</Dialog.Close>
                <Button
                  variant="destructive"
                  onPress={() => {
                    setAsking(false);
                    onDiscard();
                  }}
                >
                  {labels.discard}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog>
          <Button loading={saving} onPress={onSave}>
            {labels.save}
          </Button>
        </Cluster>
      </Stack>
    </Card>
  );
}
