import * as React from "react";
import { AccessibilityInfo, Platform, type TextInputInstance } from "react-native";
import {
  Alert,
  Button,
  Card,
  FormField,
  Heading,
  Input,
  RadioGroup,
  Stack,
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

/** Place it in a screen that scrolls and moves above the keyboard. */
export function ContactForm({
  topics,
  initialRequest = { email: "", topic: topics[0].value, message: "" },
  initialStatus = "editing",
  onSubmit,
  labels = contactFormLabels,
}: {
  topics: [ContactTopic, ...ContactTopic[]];
  initialRequest?: ContactRequest;
  initialStatus?: ContactStatus;
  /** Send the request. A rejected promise shows the server error and keeps the text. */
  onSubmit: (request: ContactRequest) => Promise<void>;
  labels?: ContactFormLabels;
}) {
  const email = React.useRef<TextInputInstance>(null);
  const message = React.useRef<TextInputInstance>(null);
  const [request, setRequest] = React.useState(initialRequest);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [status, setStatus] = React.useState<ContactStatus>(initialStatus);

  const update = (change: Partial<ContactRequest>) =>
    setRequest((current) => ({ ...current, ...change }));

  // Android announces the alert by itself; iOS has no live regions.
  const announce = (text: string) => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
  };

  async function send() {
    const nextErrors = check(request, labels);
    setErrors(nextErrors);
    if (nextErrors.email) return email.current?.focus();
    if (nextErrors.message) return message.current?.focus();
    setStatus("sending");
    try {
      await onSubmit(request);
      setStatus("sent");
      announce(labels.sentTitle);
    } catch {
      setStatus("failed");
      announce(labels.failedTitle);
    }
  }

  return (
    <Card>
      <Card.Header>
        <Heading level={2}>{labels.title}</Heading>
        <Card.Description>{labels.description}</Card.Description>
      </Card.Header>
      <Card.Content>
        {status === "sent" ? (
          <Stack>
            <Alert variant="success">
              <Alert.Title>{labels.sentTitle}</Alert.Title>
              <Alert.Description>{labels.sentDescription}</Alert.Description>
            </Alert>
            <Button
              variant="outline"
              onPress={() => {
                update({ message: "" });
                setStatus("editing");
              }}
            >
              {labels.sendAnother}
            </Button>
          </Stack>
        ) : (
          <Stack>
            {status === "failed" && (
              <Alert variant="danger" role="alert">
                <Alert.Title>{labels.failedTitle}</Alert.Title>
                <Alert.Description>{labels.failedDescription}</Alert.Description>
              </Alert>
            )}
            <FormField required invalid={Boolean(errors.email)}>
              <FormField.Label>{labels.email}</FormField.Label>
              <FormField.Control>
                <Input
                  ref={email}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="next"
                  submitBehavior="submit"
                  textContentType="emailAddress"
                  value={request.email}
                  onChangeText={(value) => update({ email: value })}
                  onSubmitEditing={() => message.current?.focus()}
                />
              </FormField.Control>
              <FormField.Description>{labels.emailHint}</FormField.Description>
              <FormField.Error>{errors.email}</FormField.Error>
            </FormField>

            <FormField>
              <FormField.Label>{labels.topic}</FormField.Label>
              <FormField.Control>
                <RadioGroup value={request.topic} onValueChange={(topic) => update({ topic })}>
                  {topics.map((topic) => (
                    <RadioGroup.Item key={topic.value} value={topic.value}>
                      {topic.label}
                    </RadioGroup.Item>
                  ))}
                </RadioGroup>
              </FormField.Control>
            </FormField>

            <FormField required invalid={Boolean(errors.message)}>
              <FormField.Label>{labels.message}</FormField.Label>
              <FormField.Control>
                <Textarea
                  ref={message}
                  value={request.message}
                  onChangeText={(value) => update({ message: value })}
                />
              </FormField.Control>
              <FormField.Description>{labels.messageHint}</FormField.Description>
              <FormField.Error>{errors.message}</FormField.Error>
            </FormField>

            <Button loading={status === "sending"} onPress={send}>
              {labels.submit}
            </Button>
          </Stack>
        )}
      </Card.Content>
    </Card>
  );
}
