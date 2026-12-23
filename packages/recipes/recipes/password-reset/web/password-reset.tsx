"use client";

import * as React from "react";
import {
  Alert,
  Button,
  Card,
  Center,
  FormField,
  Heading,
  Input,
  Link,
  Stack,
  Text,
} from "prism:system";
import styles from "./password-reset.module.css";

export const passwordResetLabels = {
  title: "Reset the password",
  description: "Enter the address of your account. We will send a link that works for one hour.",
  email: "Email",
  emailError: "Enter an address such as name@company.com.",
  submit: "Send the link",
  failedTitle: "The link was not sent",
  failedDescription: "Something went wrong on our side. Try again in a minute.",
  sentTitle: "Check your mail",
  sentDescription: (email: string) =>
    `If ${email} has an account, the link is on its way. Look in the spam folder too.`,
  tryAnother: "Use another address",
  back: "Back to sign-in",
};
export type PasswordResetLabels = typeof passwordResetLabels;

type Status = "editing" | "sending" | "failed" | "sent";

export function PasswordReset({
  signInHref,
  initialEmail = "",
  initialStatus = "editing",
  onRequest,
  labels = passwordResetLabels,
}: {
  signInHref: string;
  initialEmail?: string;
  initialStatus?: Status;
  /**
   * Resolve for unknown addresses too: the page must not tell a stranger who
   * has an account. Reject only when nothing could be sent at all.
   */
  onRequest: (email: string) => Promise<void>;
  labels?: PasswordResetLabels;
}) {
  const id = React.useId();
  const input = React.useRef<HTMLInputElement>(null);
  const result = React.useRef<HTMLDivElement>(null);
  const [email, setEmail] = React.useState(initialEmail);
  const [invalid, setInvalid] = React.useState(false);
  const [status, setStatus] = React.useState<Status>(initialStatus);

  React.useEffect(() => {
    if (status === "failed" || status === "sent") result.current?.focus();
  }, [status]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const valid = /^\S+@\S+\.\S+$/.test(email);
    setInvalid(!valid);
    if (!valid) {
      input.current?.focus();
      return;
    }
    setStatus("sending");
    try {
      await onRequest(email);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <main className={styles.page}>
      <Center>
        <Card variant="elevated" className={styles.card}>
          <Card.Header>
            <Heading level={1}>{labels.title}</Heading>
          </Card.Header>
          <Card.Content>
            <Stack>
              {status === "sent" ? (
                <>
                  <Alert ref={result} tabIndex={-1} variant="success">
                    <Alert.Title>{labels.sentTitle}</Alert.Title>
                    <Alert.Description>{labels.sentDescription(email)}</Alert.Description>
                  </Alert>
                  <Button variant="outline" onClick={() => setStatus("editing")}>
                    {labels.tryAnother}
                  </Button>
                </>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <Stack>
                    <Text>{labels.description}</Text>
                    {status === "failed" && (
                      <Alert ref={result} tabIndex={-1} variant="danger" role="alert">
                        <Alert.Title>{labels.failedTitle}</Alert.Title>
                        <Alert.Description>{labels.failedDescription}</Alert.Description>
                      </Alert>
                    )}
                    <FormField id={`${id}-email`} required invalid={invalid}>
                      <FormField.Label>{labels.email}</FormField.Label>
                      <FormField.Control asChild>
                        <Input
                          ref={input}
                          type="email"
                          autoComplete="email"
                          dir="ltr"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                        />
                      </FormField.Control>
                      <FormField.Error>{labels.emailError}</FormField.Error>
                    </FormField>
                    <Button type="submit" fullWidth loading={status === "sending"}>
                      {labels.submit}
                    </Button>
                  </Stack>
                </form>
              )}
            </Stack>
          </Card.Content>
          <Card.Footer>
            <Link href={signInHref}>{labels.back}</Link>
          </Card.Footer>
        </Card>
      </Center>
    </main>
  );
}
