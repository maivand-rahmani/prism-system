"use client";

/**
 * Whole screens built only from the shared contract, so every system can show
 * them. They exist to judge a visual language in context; they are not product
 * templates. Tested, copyable compositions belong to Prism Recipes.
 */
import * as React from "react";
import type { RegisteredSystem } from "../../registry";
import { runtimeComponent, withParts } from "../../showcase-ui/system-theme";
import type { ScreenState } from "../channel";
import type { Copy } from "./copy";

type ScreenProps = {
  system: RegisteredSystem;
  copy: Copy;
  state: ScreenState;
};

/** Loading, empty, and error bodies; `null` means the content itself. */
function Interruption({ system, copy, state }: ScreenProps) {
  const { Button, Card, Heading, Text } = system.components;
  if (state === "ready") return null;
  if (state === "loading") {
    const Skeleton = runtimeComponent(system, "Skeleton");
    return (
      <div className="preview-stack" role="status" aria-label={copy.loading}>
        {Skeleton ? (
          <div className="preview-stack" aria-hidden="true">
            <Skeleton className="preview-skeleton preview-skeleton--title" />
            <Skeleton className="preview-skeleton" />
            <Skeleton className="preview-skeleton" />
            <Skeleton className="preview-skeleton preview-skeleton--short" />
          </div>
        ) : (
          <Text>{copy.loading}…</Text>
        )}
      </div>
    );
  }
  if (state === "empty") {
    const EmptyState = runtimeComponent(system, "EmptyState");
    if (!EmptyState) {
      return (
        <Card className="preview-notice">
          <Heading level={2}>{copy.emptyTitle}</Heading>
          <Text>{copy.emptyText}</Text>
          <Button type="button">{copy.newTask}</Button>
        </Card>
      );
    }
    const Empty = withParts(EmptyState, "Title", "Description", "Action");
    return (
      <Empty>
        <Empty.Title>{copy.emptyTitle}</Empty.Title>
        <Empty.Description>{copy.emptyText}</Empty.Description>
        <Empty.Action>
          <Button type="button">{copy.newTask}</Button>
        </Empty.Action>
      </Empty>
    );
  }
  return (
    <div className="preview-stack">
      <Notice system={system} tone="danger" title={copy.errorTitle} text={copy.errorText} />
      <div>
        <Button type="button" variant="outline">
          {copy.retry}
        </Button>
      </div>
    </div>
  );
}

function Notice({
  system,
  tone,
  title,
  text,
}: {
  system: RegisteredSystem;
  tone: "info" | "success" | "warning" | "danger";
  title: string;
  text?: string;
}) {
  const component = runtimeComponent(system, "Alert");
  const { Badge, Card, Text } = system.components;
  if (!component) {
    return (
      <Card padding="sm">
        <Badge variant={tone}>{title}</Badge>
        {text && <Text>{text}</Text>}
      </Card>
    );
  }
  const Alert = withParts(component, "Title", "Description");
  return (
    <Alert variant={tone}>
      <Alert.Title>{title}</Alert.Title>
      {text && <Alert.Description>{text}</Alert.Description>}
    </Alert>
  );
}

/** The contract has no checkbox label of its own, so the app places one. */
function Check({
  system,
  id,
  label,
  defaultChecked,
}: {
  system: RegisteredSystem;
  id: string;
  label: string;
  defaultChecked?: boolean;
}) {
  const { Checkbox, Text } = system.components;
  return (
    <div className="preview-check">
      <Checkbox id={id} aria-labelledby={`${id}-label`} defaultChecked={defaultChecked} />
      <label htmlFor={id}>
        <Text as="span" id={`${id}-label`}>
          {label}
        </Text>
      </label>
    </div>
  );
}

function Today(props: ScreenProps) {
  const { system, copy, state } = props;
  const { Badge, Button, Card, Heading, Text } = system.components;
  const Metric = runtimeComponent(system, "Metric");
  const Progress = runtimeComponent(system, "Progress");
  const TableRoot = runtimeComponent(system, "Table");
  const metrics = [
    [copy.done, copy.doneValue, copy.doneHint],
    [copy.focus, copy.focusValue, copy.focusHint],
    [copy.streak, copy.streakValue, copy.streakHint],
  ] as const;
  const tones = ["info", "warning", "outline"] as const;
  return (
    <div className="preview-page">
      <header className="preview-header">
        <div>
          <Heading level={1}>{copy.today}</Heading>
          <Text>{copy.todayHint}</Text>
        </div>
        <div className="preview-actions">
          <Button type="button" variant="outline">
            {copy.filter}
          </Button>
          <Button type="button">{copy.newTask}</Button>
        </div>
      </header>
      {state !== "ready" ? (
        <Interruption {...props} />
      ) : (
        <>
          <div className="preview-metrics">
            {metrics.map(([label, value, hint]) => {
              if (!Metric) {
                return (
                  <Card key={label}>
                    <Text>{label}</Text>
                    <Heading level={2}>{value}</Heading>
                    <Text>{hint}</Text>
                  </Card>
                );
              }
              const Parts = withParts(Metric, "Label", "Value", "Description");
              return (
                <Card key={label}>
                  <Parts>
                    <Parts.Label>{label}</Parts.Label>
                    <Parts.Value>{value}</Parts.Value>
                    <Parts.Description>{hint}</Parts.Description>
                  </Parts>
                </Card>
              );
            })}
          </div>
          <Notice system={system} tone="warning" title={copy.reminder} text={copy.reminderText} />
          {Progress && (
            <div className="preview-progress">
              <Text id="preview-progress-label">{copy.progress}</Text>
              <Progress aria-labelledby="preview-progress-label" value={58} max={100} />
            </div>
          )}
          {TableRoot ? (
            <TaskTable system={system} copy={copy} component={TableRoot} />
          ) : (
            copy.tasks.map(([title, area, due, status], index) => (
              <Card key={title} padding="sm">
                <div className="preview-row">
                  <div>
                    <Heading level={3}>{title}</Heading>
                    <Text>
                      {area} · {due}
                    </Text>
                  </div>
                  <Badge variant={tones[index]}>{status}</Badge>
                </div>
              </Card>
            ))
          )}
        </>
      )}
    </div>
  );
}

function TaskTable({
  system,
  copy,
  component,
}: {
  system: RegisteredSystem;
  copy: Copy;
  component: React.ElementType;
}) {
  const Table = withParts(component, "Caption", "Header", "Body", "Row", "Head", "Cell");
  const { Badge } = system.components;
  const tones = ["info", "warning", "outline"] as const;
  return (
    <div className="preview-table" tabIndex={0} role="group" aria-label={copy.plan}>
      <Table>
        <Table.Caption>{copy.plan}</Table.Caption>
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">{copy.task}</Table.Head>
            <Table.Head scope="col">{copy.area}</Table.Head>
            <Table.Head scope="col">{copy.due}</Table.Head>
            <Table.Head scope="col">{copy.status}</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {copy.tasks.map(([title, area, due, status], index) => (
            <Table.Row key={title}>
              <Table.Cell>{title}</Table.Cell>
              <Table.Cell>{area}</Table.Cell>
              <Table.Cell>{due}</Table.Cell>
              <Table.Cell>
                <Badge variant={tones[index]}>{status}</Badge>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
}

function SettingsScreen(props: ScreenProps) {
  const { system, copy, state } = props;
  const { Button, Card, Heading, Input, Separator, Switch, Text, Textarea } = system.components;
  const Field = withParts(system.components.FormField, "Label", "Control", "Description", "Error");
  const Select = withParts(system.components.Select, "Trigger", "Value", "Content", "Item");
  const [saved, setSaved] = React.useState(false);
  const invalid = state === "error";
  return (
    <div className="preview-page preview-page--narrow">
      <header>
        <Heading level={1}>{copy.settings}</Heading>
      </header>
      {state === "loading" || state === "empty" ? (
        <Interruption {...props} />
      ) : (
        <Card>
          <form
            className="preview-stack"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(true);
            }}
          >
            <div>
              <Heading level={2}>{copy.profile}</Heading>
              <Text>{copy.profileHint}</Text>
            </div>
            <div className="preview-columns">
              <Field id="preview-name" required>
                <Field.Label>{copy.name}</Field.Label>
                <Field.Control asChild>
                  <Input defaultValue={copy.nameValue} />
                </Field.Control>
              </Field>
              <Field id="preview-email" required invalid={invalid}>
                <Field.Label>{copy.email}</Field.Label>
                <Field.Control asChild>
                  <Input
                    key={state}
                    dir="ltr"
                    type={invalid ? "text" : "email"}
                    defaultValue={invalid ? "laila.example.com" : "laila@example.com"}
                  />
                </Field.Control>
                {invalid && <Field.Error>{copy.emailError}</Field.Error>}
              </Field>
            </div>
            <Field id="preview-language">
              <Field.Label>{copy.language}</Field.Label>
              <Select defaultValue="current">
                <Field.Control asChild>
                  <Select.Trigger>
                    <Select.Value>{copy.languageValue}</Select.Value>
                  </Select.Trigger>
                </Field.Control>
                <Select.Content>
                  <Select.Item value="current">{copy.languageValue}</Select.Item>
                  <Select.Item value="de">Deutsch</Select.Item>
                </Select.Content>
              </Select>
            </Field>
            <Field id="preview-about">
              <Field.Label>{copy.about}</Field.Label>
              <Field.Control asChild>
                <Textarea defaultValue={copy.aboutValue} rows={3} />
              </Field.Control>
            </Field>
            <Separator />
            <Heading level={2}>{copy.notifications}</Heading>
            <div className="preview-row">
              <Text as="span" id="preview-quiet">
                {copy.quiet}
              </Text>
              <Switch aria-labelledby="preview-quiet" defaultChecked />
            </div>
            <Check system={system} id="preview-weekly" label={copy.weekly} defaultChecked />
            <Check system={system} id="preview-mentions" label={copy.mentions} />
            {saved && !invalid && (
              <Notice system={system} tone="success" title={copy.saved} text={copy.savedText} />
            )}
            <div className="preview-actions">
              <Button type="submit">{copy.save}</Button>
              <Button type="button" variant="ghost" onClick={() => setSaved(false)}>
                {copy.cancel}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

function SignInScreen({ system, copy, state }: ScreenProps) {
  const { Button, Card, Heading, Input, Link, Text } = system.components;
  const Field = withParts(system.components.FormField, "Label", "Control");
  return (
    <div className="preview-page preview-page--center">
      <Card>
        <form className="preview-stack" onSubmit={(event) => event.preventDefault()}>
          <div>
            <Heading level={1}>{copy.signIn}</Heading>
            <Text>{copy.signInHint}</Text>
          </div>
          {state === "error" && <Notice system={system} tone="danger" title={copy.signInError} />}
          <Field id="preview-signin-email" required>
            <Field.Label>{copy.email}</Field.Label>
            <Field.Control asChild>
              <Input
                key={state}
                dir="ltr"
                type="email"
                autoComplete="off"
                defaultValue={state === "empty" ? "" : "laila@example.com"}
              />
            </Field.Control>
          </Field>
          <Field id="preview-signin-password" required invalid={state === "error"}>
            <Field.Label>{copy.password}</Field.Label>
            <Field.Control asChild>
              <Input
                key={state}
                dir="ltr"
                type="password"
                autoComplete="off"
                defaultValue={state === "empty" ? "" : "sample-only"}
              />
            </Field.Control>
          </Field>
          <Check system={system} id="preview-remember" label={copy.remember} defaultChecked />
          <Button type="submit" fullWidth loading={state === "loading"}>
            {copy.signIn}
          </Button>
          <Link href="#preview">{copy.forgot}</Link>
        </form>
      </Card>
    </div>
  );
}

function InboxScreen(props: ScreenProps) {
  const { system, copy, state } = props;
  const { Badge, Button, Card, Heading, Input, Text } = system.components;
  const Tabs = withParts(system.components.Tabs, "List", "Trigger", "Content");
  const Avatar = runtimeComponent(system, "Avatar");
  const list = (
    <ul className="preview-list">
      {copy.messages.map(([sender = "", subject, text, badge]) => {
        const Parts = Avatar ? withParts(Avatar, "Fallback") : null;
        return (
          <li key={subject}>
            <Card padding="sm">
              <div className="preview-message">
                {Parts && (
                  <Parts aria-hidden="true">
                    <Parts.Fallback>{sender.slice(0, 1)}</Parts.Fallback>
                  </Parts>
                )}
                <div className="preview-message-text">
                  <Text>{sender}</Text>
                  <Heading level={2}>{subject}</Heading>
                  <Text>{text}</Text>
                </div>
                {badge && <Badge>{badge}</Badge>}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="preview-page preview-page--narrow">
      <header className="preview-header">
        <Heading level={1}>{copy.inbox}</Heading>
        <Button type="button" variant="secondary">
          {copy.filter}
        </Button>
      </header>
      <Input type="search" aria-label={copy.search} placeholder={copy.search} />
      <Tabs defaultValue="all">
        <Tabs.List aria-label={copy.inbox}>
          <Tabs.Trigger value="all">{copy.inbox}</Tabs.Trigger>
          <Tabs.Trigger value="notes">{copy.notes}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="all">
          {state === "ready" ? list : <Interruption {...props} />}
        </Tabs.Content>
        <Tabs.Content value="notes">
          <Text>{copy.emptyText}</Text>
        </Tabs.Content>
      </Tabs>
    </div>
  );
}

export const SCREENS: Record<string, { title: string; Component: React.FC<ScreenProps> }> = {
  today: { title: "Dashboard", Component: Today },
  inbox: { title: "List", Component: InboxScreen },
  settings: { title: "Form", Component: SettingsScreen },
  "sign-in": { title: "Sign in", Component: SignInScreen },
};
