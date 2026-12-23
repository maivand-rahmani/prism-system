# Compose with Harbor

These examples use components from the current twenty-nine-component required
contract (version 4) and public package imports.
They also work with a different system implementing the same contract after changing
the package import.
Optional capabilities must be checked in the installed `./manifest` first: a component
is available only as a key in `manifest.components`, and `capabilities.categories` maps
names to categories rather than declaring availability.
Import `@prism-system/ui-harbor/styles.css` once in the application entry point.
For Tailwind v4, use the import order shown in [README.md](./README.md). The
package root is a client entry: in Next.js App Router a Server Component may
import and render the components as named client references, while
`@prism-system/ui-harbor/tokens` stays server-safe for server code. A client reference
does not expose static compound members, so a Server Component renders Card
through the flat exports `CardHeader`, `CardTitle`, `CardDescription`,
`CardContent`, and `CardFooter`; `Card.Header` and the other compound statics
work inside client components (see the wrapper note after the content page).

## A content page

The product owns content, routes, actions, and page composition. The package
owns typography, surfaces, component spacing, variants, and interaction states.

```tsx
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Heading,
  Link,
  Stack,
  Text,
} from "@prism-system/ui-harbor";

export function Overview({ onCreate }: { onCreate: () => void }) {
  return (
    <Container as="main">
      <Stack>
        <Heading level={1}>Your workspace</Heading>
        <Text>Keep the next step visible to everyone on the team.</Text>
        <Card>
          <CardHeader>
            <CardTitle>Start a project</CardTitle>
            <CardDescription>Give your work a shared home.</CardDescription>
          </CardHeader>
          <CardContent>
            <Stack direction="horizontal" wrap>
              <Button onClick={onCreate}>Create project</Button>
              <Link href="/projects">Browse projects</Link>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
```

`Stack` uses `direction` and `wrap`; it has no `variant` prop. Use semantic
HTML for product regions and layout utilities for product placement. Choose
token names from `prism-ds tokens`, rather than inventing utilities or applying
visual classes to package components.

The content page is a Server Component, so it imports the flat Card parts: a
client reference exposes the export itself, not static members like
`Card.Header`. When compound syntax is preferred, move the Card composition into
a small client module and render that module from the server page:

```tsx
"use client";

import type { ReactNode } from "react";
import { Card } from "@prism-system/ui-harbor";

export function ProjectCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <Card.Header>
        <Card.Title>{title}</Card.Title>
      </Card.Header>
      <Card.Content>{children}</Card.Content>
    </Card>
  );
}
```

The server page then renders `<ProjectCard title="Start a project">...</ProjectCard>`,
and the compound statics run inside the client bundle.

## An interactive form

In Next.js App Router this module needs `"use client"` for its own state and
handlers; the package root is already a client entry, so importing its components
does not require the directive by itself. Supply the real product action through
`onSave`; validation and request state remain in the product.

```tsx
"use client";

import * as React from "react";
import { Button, FormField, Input, Select, Stack, Text } from "@prism-system/ui-harbor";

export function InviteForm({
  onSave,
}: {
  onSave: (input: { email: string; role: string }) => Promise<void>;
}) {
  const id = React.useId();
  const emailRef = React.useRef<HTMLInputElement>(null);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("member");
  const [error, setError] = React.useState<string>();
  const [requestError, setRequestError] = React.useState<string>();
  const [pending, setPending] = React.useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setRequestError(undefined);
    if (!email.trim() || !emailRef.current?.validity.valid) {
      setError("Enter a valid email address.");
      emailRef.current?.focus();
      return;
    }
    setError(undefined);
    setPending(true);
    try {
      await onSave({ email: email.trim(), role });
    } catch {
      setRequestError("The invitation could not be sent. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack>
        <FormField id={`${id}-email`} required invalid={Boolean(error)} disabled={pending}>
          <FormField.Label>Email address</FormField.Label>
          <FormField.Control asChild>
            <Input
              ref={emailRef}
              type="email"
              required
              autoComplete="email"
              value={email}
              aria-describedby={`${id}-privacy`}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField.Control>
          <FormField.Description>Use the address your teammate works with.</FormField.Description>
          {error && <FormField.Error>{error}</FormField.Error>}
        </FormField>
        <Text id={`${id}-privacy`}>This address is used only for this invitation.</Text>
        <Select value={role} onValueChange={setRole} disabled={pending}>
          <FormField id={`${id}-role`} disabled={pending}>
            <FormField.Label>Role</FormField.Label>
            <FormField.Control asChild>
              <Select.Trigger>
                <Select.Value />
              </Select.Trigger>
            </FormField.Control>
            <FormField.Description>
              Choose the permissions for this workspace.
            </FormField.Description>
          </FormField>
          <Select.Content>
            <Select.Item value="member">Member</Select.Item>
            <Select.Item value="viewer">Viewer</Select.Item>
          </Select.Content>
        </Select>
        {requestError && <Text role="alert">{requestError}</Text>}
        <Button type="submit" loading={pending}>
          Send invitation
        </Button>
      </Stack>
    </form>
  );
}
```

`FormField.Control asChild` forwards the field id and state to its one child,
preserves the child's ref and handlers, and combines existing ARIA descriptions
with the mounted help/error parts. Client registration updates those part
references after hydration. The default `Control` renders a `div` wrapper;
use `asChild` to wire the actual focusable control. For `Select`, wire the
`Trigger`, and set root `Select.disabled` for its popup behavior too.

`FormField.required` exposes `aria-required`. Set native `Input.required` when
native validity is needed. `noValidate` in this example lets the product choose
when to display the error and focus the preserved input ref. Root `invalid`
sets the input's invalid appearance without an additional system-specific prop.

`DatePicker`, `NumberField`, `Slider`, and `FileUpload` render their native input
directly with a fixed type. `Combobox.Input` is also the real, focusable text
input. Use each with `FormField.Control asChild` to wire the field id, ARIA
state, and ref; the controls keep their native value, change, and form behavior.
`FileUpload` stays a native file input rather than adding dropzone behavior.

## Verify the consumer

Run `prism-ds check --cwd . --css <entry.css>` to check configuration, component
usage, and the selected CSS entry, or `prism-ds check-usage --cwd .` for usage
alone. These checks are read-only. They catch supported syntax violations, not
every visual override: semantic utility classes and unrelated stylesheets still
need review. Inspect keyboard access, focus, errors, disabled state, and responsive
composition in the real product.

## Icons in composition

Icons are imported from the dedicated entrypoint, never the root:

```tsx
"use client";

import * as React from "react";
import { Button } from "@prism-system/ui-harbor";
import { CheckIcon, LoadingIcon, SearchIcon } from "@prism-system/ui-harbor/icons";

export function IconActions() {
  const [saving, setSaving] = React.useState(false);

  return (
    <>
      <Button type="button" aria-label="Search plans">
        <SearchIcon aria-hidden="true" />
      </Button>

      <Button type="button" loading={saving} loadingText="Saving…" onClick={() => setSaving(true)}>
        <CheckIcon aria-hidden="true" />
        Save plan
      </Button>

      {saving && <LoadingIcon className="maivand-harbor-icon-spin" label="Saving" />}
    </>
  );
}
```

Keep the icon decorative inside a labeled button; give a standalone meaningful icon a
`label`. Do not pass a fixed color: the icon inherits the surrounding text or status
color. Use `size` only when the surrounding type does not already establish the right
scale. See [ICONS.md](./ICONS.md).
