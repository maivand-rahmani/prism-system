"use client";

import * as React from "react";
import {
  Alert,
  Button,
  Card,
  Cluster,
  Heading,
  RadioGroup,
  Skeleton,
  Stack,
  Text,
} from "prism:system";

/** Only the fields whose values differ; equal ones need no decision. */
export interface ConflictField {
  id: string;
  label: string;
  /** Values as text a person can compare. */
  mine: string;
  theirs: string;
}

export type ConflictSide = "mine" | "theirs";

export type ConflictSource =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; fields: ConflictField[]; savedBy: string };

export const editConflictLabels = {
  title: "Someone saved this before you",
  description: (savedBy: string) =>
    `${savedBy}. Choose what to keep in each field. Nothing is saved until you press the button.`,
  mine: "Yours",
  theirs: "Saved",
  save: "Save the chosen version",
  allTheirs: "Drop my changes",
  loading: "Loading the saved version…",
  loadFailedTitle: "The saved version did not load",
  loadFailedDescription: "Your changes are still in this window. Try again.",
  retry: "Try again",
  saveFailedTitle: "The record changed once more",
  saveFailedDescription: "Load the newest version and choose again.",
  savedTitle: "The record is saved",
  savedDescription: "It holds the values you chose.",
};
export type EditConflictLabels = typeof editConflictLabels;

type Status = "choosing" | "saving" | "failed" | "saved";

export function EditConflict({
  source,
  initialStatus = "choosing",
  onRetry,
  onResolve,
  labels = editConflictLabels,
}: {
  source: ConflictSource;
  initialStatus?: Status;
  /** Load the newest saved version again. */
  onRetry: () => void;
  /** Send the choice with the revision it was made for. Reject when the server refuses again. */
  onResolve: (choices: Record<string, ConflictSide>) => Promise<void>;
  labels?: EditConflictLabels;
}) {
  const id = React.useId();
  const result = React.useRef<HTMLDivElement>(null);
  const [status, setStatus] = React.useState<Status>(initialStatus);
  const [chosen, setChosen] = React.useState<Record<string, ConflictSide>>({});
  const fields = source.status === "ready" ? source.fields : [];

  React.useEffect(() => {
    if (status === "saved" || status === "failed") result.current?.focus();
  }, [status]);

  async function resolve(choices: Record<string, ConflictSide>) {
    setStatus("saving");
    try {
      await onResolve(choices);
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  const everyField = (side: (field: ConflictField) => ConflictSide) =>
    Object.fromEntries(fields.map((field) => [field.id, side(field)]));

  if (status === "saved") {
    return (
      <Alert ref={result} tabIndex={-1} variant="success">
        <Alert.Title>{labels.savedTitle}</Alert.Title>
        <Alert.Description>{labels.savedDescription}</Alert.Description>
      </Alert>
    );
  }

  return (
    <Card variant="outline" aria-busy={source.status === "loading"}>
      <Card.Header>
        <Heading level={2}>{labels.title}</Heading>
        {source.status === "ready" && (
          <Card.Description>{labels.description(source.savedBy)}</Card.Description>
        )}
      </Card.Header>
      <Card.Content>
        <Stack>
          {source.status === "loading" && (
            <>
              <Text role="status">{labels.loading}</Text>
              <Skeleton />
              <Skeleton />
            </>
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
            <>
              {status === "failed" && (
                <>
                  <Alert ref={result} tabIndex={-1} variant="warning" role="alert">
                    <Alert.Title>{labels.saveFailedTitle}</Alert.Title>
                    <Alert.Description>{labels.saveFailedDescription}</Alert.Description>
                  </Alert>
                  <div>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setChosen({});
                        setStatus("choosing");
                        onRetry();
                      }}
                    >
                      {labels.retry}
                    </Button>
                  </div>
                </>
              )}
              {fields.map((field) => (
                <Stack key={field.id}>
                  <Heading level={3} id={`${id}-${field.id}`}>
                    {field.label}
                  </Heading>
                  <RadioGroup
                    aria-labelledby={`${id}-${field.id}`}
                    value={chosen[field.id] ?? "mine"}
                    onValueChange={(side) =>
                      setChosen((current) => ({ ...current, [field.id]: side as ConflictSide }))
                    }
                  >
                    <RadioGroup.Item value="mine">
                      {labels.mine}: {field.mine}
                    </RadioGroup.Item>
                    <RadioGroup.Item value="theirs">
                      {labels.theirs}: {field.theirs}
                    </RadioGroup.Item>
                  </RadioGroup>
                </Stack>
              ))}
              <Cluster>
                <Button
                  loading={status === "saving"}
                  disabled={status === "failed"}
                  onClick={() => resolve(everyField((field) => chosen[field.id] ?? "mine"))}
                >
                  {labels.save}
                </Button>
                <Button
                  variant="outline"
                  disabled={status === "saving" || status === "failed"}
                  onClick={() => resolve(everyField(() => "theirs"))}
                >
                  {labels.allTheirs}
                </Button>
              </Cluster>
            </>
          )}
        </Stack>
      </Card.Content>
    </Card>
  );
}
