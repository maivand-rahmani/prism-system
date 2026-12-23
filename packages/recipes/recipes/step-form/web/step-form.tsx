"use client";

import * as React from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Heading,
  Input,
  NumberField,
  RadioGroup,
  Stack,
  Text,
} from "prism:system";
import styles from "./step-form.module.css";

export interface GoalDraft {
  name: string;
  minutes: string;
  rhythm: string;
}

export const stepFormLabels = {
  steps: "Steps",
  stepNames: ["Goal", "Rhythm", "Review"] as [string, string, string],
  done: "Done",
  now: "Now",
  later: "Later",
  goalTitle: "What do you want to do?",
  name: "Name of the goal",
  nameHint: "A verb helps: “Read”, “Walk”, “Practice Dari”.",
  nameError: "Give the goal a name.",
  rhythmTitle: "How often and for how long?",
  rhythm: "How often",
  minutes: "Minutes each time",
  minutesError: "Enter a number from 5 to 240.",
  reviewTitle: "Is everything right?",
  minutesValue: (minutes: string) => `${minutes} minutes`,
  change: (field: string) => `Change: ${field}`,
  back: "Back",
  next: "Next",
  submit: "Create the goal",
  failedTitle: "The goal was not created",
  failedDescription: "Your answers are still here. Try again.",
  createdTitle: "The goal is ready",
  createdDescription: "It appears in the plan from tomorrow.",
  again: "Create one more",
};
export type StepFormLabels = typeof stepFormLabels;

type Status = "editing" | "sending" | "failed" | "created";
type Step = 0 | 1 | 2;
type FieldName = "name" | "minutes";

/** The fields that stop a step, in the order they appear on it. */
function invalidFields(step: Step, { name, minutes }: GoalDraft): FieldName[] {
  if (step === 0) return name.trim() === "" ? ["name"] : [];
  if (step === 1) {
    const value = Number(minutes);
    return Number.isInteger(value) && value >= 5 && value <= 240 ? [] : ["minutes"];
  }
  return [];
}

const emptyDraft = (rhythm: string): GoalDraft => ({ name: "", minutes: "30", rhythm });

export function StepForm({
  rhythms,
  initialDraft = emptyDraft(rhythms[0].value),
  initialStep = 0,
  initialStatus = "editing",
  onSubmit,
  labels = stepFormLabels,
}: {
  rhythms: [Option, ...Option[]];
  initialDraft?: GoalDraft;
  initialStep?: Step;
  initialStatus?: Status;
  /** Reject to keep every answer and show the error on the last step. */
  onSubmit: (draft: GoalDraft) => Promise<void>;
  labels?: StepFormLabels;
}) {
  const id = React.useId();
  const form = React.useRef<HTMLFormElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const result = React.useRef<HTMLDivElement>(null);
  const [draft, setDraft] = React.useState(initialDraft);
  const [step, setStep] = React.useState<Step>(initialStep);
  const [status, setStatus] = React.useState<Status>(initialStatus);
  const [invalid, setInvalid] = React.useState<FieldName[]>([]);

  const update = (change: Partial<GoalDraft>) => setDraft((current) => ({ ...current, ...change }));

  const goTo = (next: Step) => {
    setInvalid([]);
    setStatus("editing");
    setStep(next);
  };

  // The first render keeps the page's own focus; every later step moves it.
  const shownStep = React.useRef(initialStep);
  React.useEffect(() => {
    if (shownStep.current !== step) heading.current?.focus();
    shownStep.current = step;
  }, [step]);
  React.useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [invalid]);
  React.useEffect(() => {
    if (status === "failed" || status === "created") result.current?.focus();
  }, [status]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    const wrong = invalidFields(step, draft);
    setInvalid(wrong);
    if (wrong.length > 0) return;
    if (step < 2) {
      goTo((step + 1) as Step);
      return;
    }
    setStatus("sending");
    try {
      await onSubmit(draft);
      setStatus("created");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "created") {
    return (
      <Card>
        <Card.Content>
          <Stack>
            <Alert ref={result} tabIndex={-1} variant="success">
              <Alert.Title>{labels.createdTitle}</Alert.Title>
              <Alert.Description>{labels.createdDescription}</Alert.Description>
            </Alert>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setDraft(emptyDraft(rhythms[0].value));
                  goTo(0);
                }}
              >
                {labels.again}
              </Button>
            </div>
          </Stack>
        </Card.Content>
      </Card>
    );
  }

  const rhythmLabel = rhythms.find(({ value }) => value === draft.rhythm)?.label ?? "";
  const titles = [labels.goalTitle, labels.rhythmTitle, labels.reviewTitle];

  return (
    <Card>
      <Card.Content>
        <form ref={form} onSubmit={handleSubmit} noValidate>
          <Stack>
            <ol className={styles.steps} aria-label={labels.steps}>
              {labels.stepNames.map((name, index) => (
                <li
                  key={name}
                  className={styles.step}
                  aria-current={index === step ? "step" : undefined}
                >
                  <Text as="span">{name}</Text>
                  <Badge
                    size="sm"
                    variant={index < step ? "success" : index === step ? "info" : "outline"}
                  >
                    {index < step ? labels.done : index === step ? labels.now : labels.later}
                  </Badge>
                </li>
              ))}
            </ol>

            <Heading ref={heading} level={2} tabIndex={-1}>
              {titles[step]}
            </Heading>

            {step === 0 && (
              <FormField id={`${id}-name`} required invalid={invalid.includes("name")}>
                <FormField.Label>{labels.name}</FormField.Label>
                <FormField.Control asChild>
                  <Input
                    value={draft.name}
                    onChange={(event) => update({ name: event.target.value })}
                  />
                </FormField.Control>
                <FormField.Description>{labels.nameHint}</FormField.Description>
                <FormField.Error>{labels.nameError}</FormField.Error>
              </FormField>
            )}

            {step === 1 && (
              <>
                <Text as="span" id={`${id}-rhythm`}>
                  {labels.rhythm}
                </Text>
                <RadioGroup
                  aria-labelledby={`${id}-rhythm`}
                  value={draft.rhythm}
                  onValueChange={(rhythm) => update({ rhythm })}
                >
                  {rhythms.map((option) => (
                    <RadioGroup.Item key={option.value} value={option.value}>
                      {option.label}
                    </RadioGroup.Item>
                  ))}
                </RadioGroup>
                <FormField id={`${id}-minutes`} required invalid={invalid.includes("minutes")}>
                  <FormField.Label>{labels.minutes}</FormField.Label>
                  <FormField.Control asChild>
                    <NumberField
                      min={5}
                      max={240}
                      step={5}
                      value={draft.minutes}
                      onChange={(event) => update({ minutes: event.target.value })}
                    />
                  </FormField.Control>
                  <FormField.Error>{labels.minutesError}</FormField.Error>
                </FormField>
              </>
            )}

            {step === 2 && (
              <>
                {status === "failed" && (
                  <Alert ref={result} tabIndex={-1} variant="danger" role="alert">
                    <Alert.Title>{labels.failedTitle}</Alert.Title>
                    <Alert.Description>{labels.failedDescription}</Alert.Description>
                  </Alert>
                )}
                <Answer
                  term={labels.name}
                  value={draft.name}
                  change={labels.change(labels.name)}
                  onChange={() => goTo(0)}
                />
                <Answer
                  term={labels.rhythm}
                  value={`${rhythmLabel} · ${labels.minutesValue(draft.minutes)}`}
                  change={labels.change(labels.rhythm)}
                  onChange={() => goTo(1)}
                />
              </>
            )}

            <div className={styles.actions}>
              <Button type="submit" loading={status === "sending"}>
                {step === 2 ? labels.submit : labels.next}
              </Button>
              {step > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={status === "sending"}
                  onClick={() => goTo((step - 1) as Step)}
                >
                  {labels.back}
                </Button>
              )}
            </div>
          </Stack>
        </form>
      </Card.Content>
    </Card>
  );
}

function Answer({
  term,
  value,
  change,
  onChange,
}: {
  term: string;
  value: string;
  change: string;
  onChange: () => void;
}) {
  return (
    <div className={styles.answer}>
      <div>
        <Heading level={3}>{term}</Heading>
        <Text as="span">{value}</Text>
      </div>
      <Button type="button" variant="link" onClick={onChange}>
        {change}
      </Button>
    </div>
  );
}

interface Option {
  value: string;
  label: string;
}
