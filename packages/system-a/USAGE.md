# Compose with System A

The content-page and interactive-form examples use the twenty-nine required components
of the current contract (version 4) and public package imports; the later
data-presentation notes also demonstrate the optional `Table` and `SearchField` after
checking availability in the installed manifest.
Examples that use only required components also work with a different system
implementing the same contract after changing the package import; the optional `Table`
and `SearchField` notes require that system to declare those capabilities.
Optional capabilities must be checked in the installed `./manifest` first: a component
is available only as a key in `manifest.components`, and `capabilities.categories` maps
names to categories rather than declaring availability.
Import `@prism-system/ui-system-a/styles.css` once in the application entry point.
For Tailwind v4, use the import order shown in [README.md](./README.md). The package
uses Instrument Sans for the interface, Newsreader for display headings and metric
figures, and IBM Plex Mono for labels and identifiers; load those families in the
application (self-hosted or through a font service) before rendering. The package root
is a client entry: in Next.js App Router a Server Component may
import and render the components as named client references, while
`@prism-system/ui-system-a/tokens` stays server-safe for server code. A client
reference does not expose static compound members, so a Server Component renders
Card through the flat exports `CardHeader`, `CardTitle`, `CardDescription`,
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
} from "@prism-system/ui-system-a";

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
import { Card } from "@prism-system/ui-system-a";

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
import { Button, FormField, Input, Select, Stack, Text } from "@prism-system/ui-system-a";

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

## Icons, density, and data presentation

Icons come from the separate catalog entrypoint. They inherit `currentColor` and
follow the surrounding text or control size, so an icon-only button needs no size
prop and must own its accessible name:

```tsx
import { Button } from "@prism-system/ui-system-a";
import { SearchIcon } from "@prism-system/ui-system-a/icons";

<Button variant="ghost" size="icon" aria-label="Search records">
  <SearchIcon />
</Button>;
```

Density and numerals are global conventions rather than per-component props. Set
`data-prism-density` on the document root (or a product shell) and every control,
table, and surface follows; use the documented numeric role in financial tables so
amounts align:

```html
<html data-prism-density="compact"></html>
```

```tsx
import { Table } from "@prism-system/ui-system-a";

<Table.Cell className="maivand-a-numeric">1,284,900.00</Table.Cell>;
```

For a labelled search box, prefer the declared `SearchField` component over a local
input composition; it owns the clear control, label association, hint and error wiring,
and the keyboard focus order. Check availability in the installed manifest first.

## Mobile composition

Touch sizing is a package concern: on a coarse pointer, controls, menu rows, selection
hits, tabs, pagination, tags, and slider thumbs resolve to at least 44px, and text-entry
controls compute to 16px. Do not add app-level `min-height`/`font-size` overrides to
"fix" a target; use the component and, if something is genuinely missing, change the
design system.

Two compositions are app-owned:

```tsx
import { Table } from "@prism-system/ui-system-a";

// Horizontal table overflow; the wrapper ships in @prism-system/ui-system-a/styles.css.
<div className="maivand-a-table-scroll">
  <Table>…</Table>
</div>;
```

```tsx
import { Dialog } from "@prism-system/ui-system-a";

// On a phone, keep the close control inside the sticky Dialog header.
<Dialog>
  <Dialog.Trigger>New report</Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>New report</Dialog.Title>
      <Dialog.Close aria-label="Close">×</Dialog.Close>
    </Dialog.Header>
    <div>…</div>
  </Dialog.Content>
</Dialog>;
```

The document itself belongs to the product: a viewport with `viewport-fit=cover`, an
early theme boot (`data-prism-theme`), `100dvh`/`100svh` shells, canvas-painted
`html/body`, safe-area padding on fixed chrome, and document `overscroll-behavior`.
Search and number fields already carry the touch keyboard defaults
(`enterKeyHint`/`inputMode`); pass your own only when the product needs a different
keyboard. See [MOBILE.md](./MOBILE.md) for the full matrix and deferrals.

## Verify the consumer

Run `prism-ds check --cwd . --css <entry.css>` to check configuration, component
usage, and the selected CSS entry, or `prism-ds check-usage --cwd .` for usage
alone. These checks are read-only. They catch supported syntax violations, not
every visual override: semantic utility classes and unrelated stylesheets still
need review. Inspect keyboard access, focus, errors, disabled state, and responsive
composition in the real product.
