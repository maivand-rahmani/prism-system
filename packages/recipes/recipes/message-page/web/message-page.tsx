"use client";

import * as React from "react";
import { Badge, Button, Center, Cluster, Heading, Link, Stack, Text } from "prism:system";
import styles from "./message-page.module.css";

export interface PageMessage {
  /** Short status above the title, for example "404". */
  status?: { text: string; tone: "info" | "success" | "danger" };
  title: string;
  /** What happened and what the visitor can do now. */
  description: string;
  /** Text a person can give to support. Never a stack trace. */
  reference?: string;
}

export function MessagePage({
  message,
  primary,
  secondary,
  onRetry,
  focusTitle = false,
}: {
  message: PageMessage;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Shown first when trying again can help. */
  onRetry?: { label: string; run: () => void };
  /** Set when this page replaces content without a navigation, as an error boundary does. */
  focusTitle?: boolean;
}) {
  const title = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);

  return (
    <main className={styles.page}>
      <Center>
        <Stack className={styles.message}>
          {message.status && (
            <div>
              <Badge variant={message.status.tone}>{message.status.text}</Badge>
            </div>
          )}
          <Heading ref={title} level={1} tabIndex={-1}>
            {message.title}
          </Heading>
          <Text>{message.description}</Text>
          {message.reference && <Text as="span">{message.reference}</Text>}
          <Cluster>
            {onRetry && <Button onClick={onRetry.run}>{onRetry.label}</Button>}
            <Button asChild variant={onRetry ? "outline" : "primary"}>
              <a href={primary.href}>{primary.label}</a>
            </Button>
            {secondary && <Link href={secondary.href}>{secondary.label}</Link>}
          </Cluster>
        </Stack>
      </Center>
    </main>
  );
}
