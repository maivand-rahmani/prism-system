"use client";

import * as React from "react";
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
  Link,
  RadioGroup,
  Select,
  Skeleton,
  Stack,
  Switch,
  Text,
} from "prism:system";
import styles from "./settings.module.css";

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
  navigation: "Settings sections",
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
  return (
    <Container as="main" className={styles.page}>
      <Stack>
        <Heading level={1}>{labels.title}</Heading>
        {source.status === "loading" && (
          <Stack aria-busy="true">
            <Text role="status">{labels.loading}</Text>
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </Stack>
        )}
        {source.status === "error" && (
          <>
            <Alert variant="danger" role="alert">
              <Alert.Title>{labels.loadFailedTitle}</Alert.Title>
              <Alert.Description>{labels.loadFailedDescription}</Alert.Description>
            </Alert>
            <div>
              <Button onClick={onRetry}>{labels.retry}</Button>
            </div>
          </>
        )}
        {source.status === "ready" && (
          <SettingsForm
            initialValues={source.values}
            languages={languages}
            weekStarts={weekStarts}
            onSave={onSave}
            initialSaveStatus={initialSaveStatus}
            labels={labels}
          />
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
  const id = React.useId();
  const name = React.useRef<HTMLInputElement>(null);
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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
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
    } catch {
      setStatus("failed");
    }
  }

  const sections = [
    { id: `${id}-profile`, label: labels.profile },
    { id: `${id}-region`, label: labels.region },
    { id: `${id}-notifications`, label: labels.notifications },
  ] as const;

  return (
    <div className={styles.columns}>
      <nav aria-label={labels.navigation}>
        <ul className={styles.sections}>
          {sections.map((section) => (
            <li key={section.id}>
              <Link href={`#${section.id}`}>{section.label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <form onSubmit={handleSubmit} noValidate>
        <Stack>
          <Section {...sections[0]}>
            <FormField id={`${id}-name`} required invalid={nameMissing}>
              <FormField.Label>{labels.name}</FormField.Label>
              <FormField.Control asChild>
                <Input
                  ref={name}
                  autoComplete="name"
                  value={draft.name}
                  onChange={(event) => update({ name: event.target.value })}
                />
              </FormField.Control>
              <FormField.Description>{labels.nameHint}</FormField.Description>
              <FormField.Error>{labels.nameError}</FormField.Error>
            </FormField>
          </Section>

          <Section {...sections[1]}>
            <Text as="span" id={`${id}-language`}>
              {labels.language}
            </Text>
            <Select value={draft.language} onValueChange={(language) => update({ language })}>
              <Select.Trigger aria-labelledby={`${id}-language`}>
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                {languages.map((option) => (
                  <Select.Item key={option.value} value={option.value}>
                    {option.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
            <Text as="span" id={`${id}-week`}>
              {labels.weekStart}
            </Text>
            <RadioGroup
              aria-labelledby={`${id}-week`}
              value={draft.weekStart}
              onValueChange={(weekStart) => update({ weekStart })}
            >
              {weekStarts.map((option) => (
                <RadioGroup.Item key={option.value} value={option.value}>
                  {option.label}
                </RadioGroup.Item>
              ))}
            </RadioGroup>
          </Section>

          <Section {...sections[2]}>
            <SwitchRow
              id={`${id}-reminders`}
              label={labels.reminders}
              hint={labels.remindersHint}
              checked={draft.reminders}
              onChange={(reminders) => update({ reminders })}
            />
            <SwitchRow
              id={`${id}-report`}
              label={labels.weeklyReport}
              hint={labels.weeklyReportHint}
              checked={draft.weeklyReport}
              onChange={(weeklyReport) => update({ weeklyReport })}
            />
          </Section>
        </Stack>

        <SaveBar
          changed={changed}
          status={status}
          onDiscard={() => {
            setDraft(saved);
            setNameMissing(false);
            setStatus("idle");
          }}
          labels={labels}
        />
      </form>
    </div>
  );
}

function Section({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={styles.section}>
      <Card>
        <Card.Header>
          <Heading level={2} id={`${id}-title`}>
            {label}
          </Heading>
        </Card.Header>
        <Card.Content>
          <Stack>{children}</Stack>
        </Card.Content>
      </Card>
    </section>
  );
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <FormField id={id}>
      <div className={styles.row}>
        <FormField.Label>{label}</FormField.Label>
        <FormField.Control asChild>
          <Switch checked={checked} onCheckedChange={onChange} />
        </FormField.Control>
        <FormField.Description>{hint}</FormField.Description>
      </div>
    </FormField>
  );
}

/** The single place to save or discard. It stays in view while the page scrolls. */
function SaveBar({
  changed,
  status,
  onDiscard,
  labels,
}: {
  changed: boolean;
  status: SaveStatus;
  onDiscard: () => void;
  labels: SettingsLabels;
}) {
  const saving = status === "saving";
  const [asking, setAsking] = React.useState(false);
  return (
    <div className={styles.saveBar}>
      {status === "saved" && !changed && (
        <Alert variant="success">
          <Alert.Title>{labels.saved}</Alert.Title>
        </Alert>
      )}
      {changed && (
        <Card variant="elevated" padding="sm">
          <Stack>
            {status === "failed" && (
              <Alert variant="danger" role="alert">
                <Alert.Title>{labels.saveFailedTitle}</Alert.Title>
                <Alert.Description>{labels.saveFailedDescription}</Alert.Description>
              </Alert>
            )}
            <div className={styles.saveRow}>
              <Text as="span" role="status">
                {labels.unsaved}
              </Text>
              <Cluster>
                <Dialog open={asking} onOpenChange={setAsking}>
                  <Dialog.Trigger asChild>
                    <Button variant="outline" disabled={saving}>
                      {labels.discard}
                    </Button>
                  </Dialog.Trigger>
                  <Dialog.Content>
                    <Dialog.Header>
                      <Dialog.Title>{labels.discardTitle}</Dialog.Title>
                      <Dialog.Description>{labels.discardDescription}</Dialog.Description>
                    </Dialog.Header>
                    <Dialog.Footer>
                      <Dialog.Close>{labels.keep}</Dialog.Close>
                      <Button
                        variant="destructive"
                        onClick={() => {
                          setAsking(false);
                          onDiscard();
                        }}
                      >
                        {labels.discard}
                      </Button>
                    </Dialog.Footer>
                  </Dialog.Content>
                </Dialog>
                <Button type="submit" loading={saving}>
                  {labels.save}
                </Button>
              </Cluster>
            </div>
          </Stack>
        </Card>
      )}
    </div>
  );
}
