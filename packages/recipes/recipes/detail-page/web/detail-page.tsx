"use client";

import * as React from "react";
import {
  Alert,
  AlertDialog,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Cluster,
  Container,
  DescriptionList,
  Heading,
  Skeleton,
  Stack,
  Text,
  Timeline,
} from "prism:system";
import styles from "./detail-page.module.css";

export interface DetailRecord {
  title: string;
  summary: string;
  status: { text: string; tone: "success" | "warning" | "danger" | "info" | "secondary" };
  facts: { id: string; name: string; value: React.ReactNode }[];
  history: { id: string; title: string; dateTime: string; time: string; detail?: string }[];
}

export type DetailSource =
  { status: "loading" } | { status: "error" } | { status: "ready"; record: DetailRecord };

export const detailPageLabels = {
  path: "Path",
  facts: "Details",
  history: "History",
  edit: "Edit",
  remove: "Delete",
  removeTitle: (title: string) => `Delete “${title}”?`,
  removeDescription: "The record and its history disappear for everyone. This cannot be undone.",
  cancel: "Keep it",
  loading: "Loading the record…",
  failedTitle: "The record did not load",
  failedDescription: "It may have been removed, or the connection was lost.",
  retry: "Try again",
};
export type DetailPageLabels = typeof detailPageLabels;

export function DetailPage({
  source,
  parents,
  editHref,
  onRemove,
  onRetry,
  labels = detailPageLabels,
}: {
  source: DetailSource;
  /** Pages above this one, from the top. */
  parents: { href: string; label: string }[];
  editHref: string;
  onRemove: () => void;
  onRetry: () => void;
  labels?: DetailPageLabels;
}) {
  const id = React.useId();
  return (
    <Container as="main" className={styles.page}>
      <Stack aria-busy={source.status === "loading"}>
        <Breadcrumbs aria-label={labels.path}>
          <Breadcrumbs.List>
            {parents.map((parent) => (
              <Breadcrumbs.Item key={parent.href}>
                <Breadcrumbs.Link href={parent.href}>{parent.label}</Breadcrumbs.Link>
              </Breadcrumbs.Item>
            ))}
            {source.status === "ready" && (
              <Breadcrumbs.Item>
                <Breadcrumbs.Current>{source.record.title}</Breadcrumbs.Current>
              </Breadcrumbs.Item>
            )}
          </Breadcrumbs.List>
        </Breadcrumbs>

        {source.status === "loading" && (
          <>
            <Text role="status">{labels.loading}</Text>
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </>
        )}
        {source.status === "error" && (
          <>
            <Alert variant="danger" role="alert">
              <Alert.Title>{labels.failedTitle}</Alert.Title>
              <Alert.Description>{labels.failedDescription}</Alert.Description>
            </Alert>
            <div>
              <Button onClick={onRetry}>{labels.retry}</Button>
            </div>
          </>
        )}
        {source.status === "ready" && (
          <>
            <div className={styles.header}>
              <Stack>
                <Heading level={1}>{source.record.title}</Heading>
                <div>
                  <Badge variant={source.record.status.tone}>{source.record.status.text}</Badge>
                </div>
              </Stack>
              <Cluster>
                <Button asChild>
                  <a href={editHref}>{labels.edit}</a>
                </Button>
                <RemoveButton title={source.record.title} onRemove={onRemove} labels={labels} />
              </Cluster>
            </div>
            <Text>{source.record.summary}</Text>

            <div className={styles.columns}>
              <Card>
                <Card.Header>
                  <Heading level={2}>{labels.facts}</Heading>
                </Card.Header>
                <Card.Content>
                  <DescriptionList>
                    {source.record.facts.map((fact) => (
                      <DescriptionList.Item key={fact.id}>
                        <DescriptionList.Term>{fact.name}</DescriptionList.Term>
                        <DescriptionList.Description>{fact.value}</DescriptionList.Description>
                      </DescriptionList.Item>
                    ))}
                  </DescriptionList>
                </Card.Content>
              </Card>
              <Card>
                <Card.Header>
                  <Heading level={2} id={`${id}-history`}>
                    {labels.history}
                  </Heading>
                </Card.Header>
                <Card.Content>
                  <Timeline aria-labelledby={`${id}-history`}>
                    {source.record.history.map((event) => (
                      <Timeline.Item key={event.id}>
                        <Timeline.Time dateTime={event.dateTime}>{event.time}</Timeline.Time>
                        <Timeline.Title>{event.title}</Timeline.Title>
                        {event.detail && (
                          <Timeline.Description>{event.detail}</Timeline.Description>
                        )}
                      </Timeline.Item>
                    ))}
                  </Timeline>
                </Card.Content>
              </Card>
            </div>
          </>
        )}
      </Stack>
    </Container>
  );
}

function RemoveButton({
  title,
  onRemove,
  labels,
}: {
  title: string;
  onRemove: () => void;
  labels: DetailPageLabels;
}) {
  return (
    <AlertDialog>
      <AlertDialog.Trigger>{labels.remove}</AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>{labels.removeTitle(title)}</AlertDialog.Title>
          <AlertDialog.Description>{labels.removeDescription}</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>{labels.cancel}</AlertDialog.Cancel>
          <AlertDialog.Action onClick={onRemove}>{labels.remove}</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog>
  );
}
