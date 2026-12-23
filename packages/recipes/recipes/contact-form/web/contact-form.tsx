"use client";

import * as React from "react";
import {
  Alert,
  Button,
  Card,
  FormField,
  Heading,
  Input,
  RadioGroup,
  Stack,
  Text,
  Textarea,
} from "prism:system";

export interface ContactTopic {
  value: string;
  label: string;
}

export interface ContactRequest {
  email: string;
  topic: string;
  message: string;
}

export type ContactStatus = "editing" | "sending" | "failed" | "sent";

export const contactFormLabels = {
  title: "Write to support",
  description: "We answer within one working day.",
  email: "Email",
  emailHint: "We use it only to answer you.",
  emailError: "Enter an address such as name@company.com.",
  topic: "Topic",
  message: "Message",
  messageHint: "What happened, where, and when. Two or three sentences are enough.",
  messageError: "Add a few more details: at least 20 characters.",
  submit: "Send",
  failedTitle: "The message was not sent",
  failedDescription: "Your text is still here. Check the connection and send it again.",
  sentTitle: "The message is on its way",
  sentDescription: "The answer will come to the address you gave.",
  sendAnother: "Write another message",
};
export type ContactFormLabels = typeof contactFormLabels;

type FieldErrors = Partial<Record<"email" | "message", string>>;

function check({ email, message }: ContactRequest, labels: ContactFormLabels): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = labels.emailError;
  if (message.trim().length < 20) errors.message = labels.messageError;
  return errors;
}

export function ContactForm({
  topics,
  initialRequest = { email: "", topic: topics[0].value, message: "" },
  initialStatus = "editing",
  onSubmit,
  labels = contactFormLabels,
}: {
  topics: [ContactTopic, ...ContactTopic[]];
  initialRequest?: ContactRequest;
  /** Where to start, for example after a full-page submit. */
  initialStatus?: ContactStatus;
  /** Send the request. A rejected promise shows the server error and keeps the text. */
  onSubmit: (request: ContactRequest) => Promise<void>;
  labels?: ContactFormLabels;
}) {
  const id = React.useId();
  const form = React.useRef<HTMLFormElement>(null);
  const result = React.useRef<HTMLDivElement>(null);
  const [request, setRequest] = React.useState(initialRequest);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [status, setStatus] = React.useState<ContactStatus>(initialStatus);

  const update = (change: Partial<ContactRequest>) =>
    setRequest((current) => ({ ...current, ...change }));

  // Focus moves after the fields have received aria-invalid.
  React.useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  // The pressed button is gone or disabled by now, so focus follows the answer.
  React.useEffect(() => {
    if (status === "sent" || status === "failed") result.current?.focus();
  }, [status]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    const nextErrors = check(request, labels);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setStatus("sending");
    try {
      await onSubmit(request);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <Card>
      <Card.Header>
        <Heading level={2}>{labels.title}</Heading>
        <Card.Description>{labels.description}</Card.Description>
      </Card.Header>
      <Card.Content>
        <Stack>
          {status === "sent" ? (
            <>
              <Alert ref={result} tabIndex={-1} variant="success">
                <Alert.Title>{labels.sentTitle}</Alert.Title>
                <Alert.Description>{labels.sentDescription}</Alert.Description>
              </Alert>
              <div>
                <Button
                  variant="outline"
                  onClick={() => {
                    update({ message: "" });
                    setStatus("editing");
                  }}
                >
                  {labels.sendAnother}
                </Button>
              </div>
            </>
          ) : (
            <form ref={form} onSubmit={handleSubmit} noValidate>
              <Stack>
                {status === "failed" && (
                  <Alert ref={result} tabIndex={-1} variant="danger" role="alert">
                    <Alert.Title>{labels.failedTitle}</Alert.Title>
                    <Alert.Description>{labels.failedDescription}</Alert.Description>
                  </Alert>
                )}
                <FormField id={`${id}-email`} required invalid={Boolean(errors.email)}>
                  <FormField.Label>{labels.email}</FormField.Label>
                  <FormField.Control asChild>
                    <Input
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      value={request.email}
                      onChange={(event) => update({ email: event.target.value })}
                    />
                  </FormField.Control>
                  <FormField.Description>{labels.emailHint}</FormField.Description>
                  <FormField.Error>{errors.email}</FormField.Error>
                </FormField>

                <Stack>
                  <Text as="span" id={`${id}-topic`}>
                    {labels.topic}
                  </Text>
                  <RadioGroup
                    aria-labelledby={`${id}-topic`}
                    value={request.topic}
                    onValueChange={(topic) => update({ topic })}
                  >
                    {topics.map((topic) => (
                      <RadioGroup.Item key={topic.value} value={topic.value}>
                        {topic.label}
                      </RadioGroup.Item>
                    ))}
                  </RadioGroup>
                </Stack>

                <FormField id={`${id}-message`} required invalid={Boolean(errors.message)}>
                  <FormField.Label>{labels.message}</FormField.Label>
                  <FormField.Control asChild>
                    <Textarea
                      rows={5}
                      value={request.message}
                      onChange={(event) => update({ message: event.target.value })}
                    />
                  </FormField.Control>
                  <FormField.Description>{labels.messageHint}</FormField.Description>
                  <FormField.Error>{errors.message}</FormField.Error>
                </FormField>

                <div>
                  <Button type="submit" loading={status === "sending"}>
                    {labels.submit}
                  </Button>
                </div>
              </Stack>
            </form>
          )}
        </Stack>
      </Card.Content>
    </Card>
  );
}
