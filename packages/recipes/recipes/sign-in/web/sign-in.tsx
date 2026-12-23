"use client";

import * as React from "react";
import {
  Alert,
  Button,
  Card,
  Cluster,
  Container,
  FormField,
  Heading,
  Input,
  Link,
  Separator,
  Stack,
  Switch,
  Text,
} from "prism:system";
import styles from "./sign-in.module.css";

export interface SignInProvider {
  id: string;
  name: string;
}

export const signInLabels = {
  continueWith: (provider: string) => `Continue with ${provider}`,
  withEmail: "Or use your email",
  email: "Email",
  password: "Password",
  showPassword: "Show the password",
  forgot: "Forgot the password?",
  submit: "Sign in",
  noAccount: "No account yet?",
  signUp: "Create one",
  failedTitle: "You are not signed in",
};
export type SignInLabels = typeof signInLabels;

export function SignIn({
  title,
  promise,
  providers,
  links,
  initialEmail = "",
  initialPending = null,
  initialError = null,
  onProvider,
  onPassword,
  labels = signInLabels,
}: {
  title: string;
  /** One or two sentences on what waits behind the door. */
  promise: string;
  providers: SignInProvider[];
  links: { forgot: string; signUp: string };
  initialEmail?: string;
  /** A provider id or `"password"` when the page opens in the middle of an attempt. */
  initialPending?: string | null;
  /** A message from the server, for example after a provider sent the visitor back. */
  initialError?: string | null;
  /** Both resolve when navigation has started and reject with a message to show. */
  onProvider: (id: string) => Promise<void>;
  onPassword: (credentials: { email: string; password: string }) => Promise<void>;
  labels?: SignInLabels;
}) {
  const id = React.useId();
  const alert = React.useRef<HTMLDivElement>(null);
  const [pending, setPending] = React.useState(initialPending);
  const [error, setError] = React.useState(initialError);
  const [passwordShown, setPasswordShown] = React.useState(false);

  async function attempt(method: string, start: () => Promise<void>) {
    setPending(method);
    setError(null);
    try {
      await start();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setPending(null);
    }
  }

  // The pressed button was disabled during the attempt, so focus needs a new home.
  const attempted = React.useRef(false);
  React.useEffect(() => {
    if (pending) attempted.current = true;
    else if (error && attempted.current) alert.current?.focus();
  }, [pending, error]);

  return (
    <Container as="main">
      <div className={styles.page}>
        <Stack>
          <Heading level={1}>{title}</Heading>
          <Text>{promise}</Text>
        </Stack>

        <Card variant="elevated">
          <Card.Content>
            <Stack>
              {error && (
                <Alert ref={alert} tabIndex={-1} variant="danger" role="alert">
                  <Alert.Title>{labels.failedTitle}</Alert.Title>
                  <Alert.Description>{error}</Alert.Description>
                </Alert>
              )}

              <div className={styles.providers}>
                {providers.map((provider) => (
                  <Button
                    key={provider.id}
                    variant="outline"
                    fullWidth
                    loading={pending === provider.id}
                    disabled={pending !== null}
                    onClick={() => attempt(provider.id, () => onProvider(provider.id))}
                  >
                    {labels.continueWith(provider.name)}
                  </Button>
                ))}
              </div>
              <Separator decorative />

              <form
                aria-labelledby={`${id}-form`}
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  const email = String(data.get("email"));
                  const password = String(data.get("password"));
                  void attempt("password", () => onPassword({ email, password }));
                }}
              >
                <Stack>
                  <Text as="span" id={`${id}-form`}>
                    {labels.withEmail}
                  </Text>
                  <FormField id={`${id}-email`} required>
                    <FormField.Label>{labels.email}</FormField.Label>
                    <FormField.Control asChild>
                      <Input
                        type="email"
                        name="email"
                        autoComplete="username"
                        dir="ltr"
                        required
                        defaultValue={initialEmail}
                      />
                    </FormField.Control>
                  </FormField>
                  <FormField id={`${id}-password`} required>
                    <FormField.Label>{labels.password}</FormField.Label>
                    <FormField.Control asChild>
                      <Input
                        type={passwordShown ? "text" : "password"}
                        name="password"
                        autoComplete="current-password"
                        dir="ltr"
                        required
                      />
                    </FormField.Control>
                  </FormField>
                  <Cluster>
                    <Switch
                      aria-labelledby={`${id}-show`}
                      checked={passwordShown}
                      onCheckedChange={setPasswordShown}
                    />
                    <Text as="span" id={`${id}-show`}>
                      {labels.showPassword}
                    </Text>
                  </Cluster>
                  <Button
                    type="submit"
                    fullWidth
                    loading={pending === "password"}
                    disabled={pending !== null}
                  >
                    {labels.submit}
                  </Button>
                  <Link href={links.forgot}>{labels.forgot}</Link>
                </Stack>
              </form>
            </Stack>
          </Card.Content>
          <Card.Footer>
            <Cluster>
              <Text as="span">{labels.noAccount}</Text>
              <Link href={links.signUp}>{labels.signUp}</Link>
            </Cluster>
          </Card.Footer>
        </Card>
      </div>
    </Container>
  );
}
