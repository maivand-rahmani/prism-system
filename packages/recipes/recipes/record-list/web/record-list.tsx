"use client";

import * as React from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Cluster,
  Container,
  DropdownMenu,
  EmptyState,
  FormField,
  Heading,
  Input,
  Link,
  Select,
  Skeleton,
  Stack,
  Text,
  Toast,
} from "prism:system";
import styles from "./record-list.module.css";

export type RecordStatus = "active" | "review" | "archived";

export interface ListRecord {
  id: string;
  href: string;
  name: string;
  summary: string;
  status: RecordStatus;
  updated: string;
}

export type RecordSource =
  { status: "loading" } | { status: "error" } | { status: "ready"; records: ListRecord[] };

export const recordListLabels = {
  title: "Projects",
  create: "New project",
  search: "Search by name",
  status: "Status",
  allStatuses: "All statuses",
  statuses: { active: "In progress", review: "In review", archived: "Archived" } as Record<
    RecordStatus,
    string
  >,
  results: (count: number) => `${count} ${count === 1 ? "project" : "projects"}`,
  actions: (name: string) => `Actions: ${name}`,
  rename: "Rename",
  archive: "Archive",
  restore: "Restore",
  updated: (when: string) => `Updated ${when}`,
  archivedToast: (name: string) => `“${name}” is archived`,
  undo: "Undo",
  close: "Close",
  notifications: "Notifications",
  loading: "Loading the projects…",
  emptyTitle: "No projects yet",
  emptyDescription: "A project keeps its goals, notes, and results in one place.",
  noMatchTitle: "Nothing matches the search",
  noMatchDescription: "Check the spelling or show all statuses.",
  clear: "Clear the search",
  failedTitle: "The projects did not load",
  failedDescription: "They are safe. Check the connection and try again.",
  retry: "Try again",
};
export type RecordListLabels = typeof recordListLabels;

const statusTone = { active: "success", review: "warning", archived: "secondary" } as const;

export function RecordList({
  source,
  onCreate,
  onRename,
  onStatusChange,
  onRetry,
  labels = recordListLabels,
}: {
  source: RecordSource;
  onCreate: () => void;
  onRename: (record: ListRecord) => void;
  /** Change the record right away and roll back in the product if the server refuses. */
  onStatusChange: (record: ListRecord, status: RecordStatus) => void;
  onRetry: () => void;
  labels?: RecordListLabels;
}) {
  const id = React.useId();
  const title = React.useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<RecordStatus | "all">("all");
  const [archived, setArchived] = React.useState<ListRecord | null>(null);

  const records = source.status === "ready" ? source.records : [];
  const needle = query.trim().toLocaleLowerCase();
  const visible = records.filter(
    (record) =>
      (status === "all" || record.status === status) &&
      record.name.toLocaleLowerCase().includes(needle),
  );

  const closeToast = () => {
    setArchived(null);
    title.current?.focus();
  };

  return (
    <Toast.Provider duration={null}>
      <Container as="main" className={styles.page}>
        <Stack>
          <div className={styles.header}>
            <Heading ref={title} level={1} tabIndex={-1}>
              {labels.title}
            </Heading>
            <Button onClick={onCreate}>{labels.create}</Button>
          </div>

          {source.status === "loading" && (
            <Stack aria-busy="true">
              <Text role="status">{labels.loading}</Text>
              {[1, 2, 3].map((key) => (
                <Card key={key} padding="md">
                  <Stack>
                    <Skeleton />
                    <Skeleton />
                  </Stack>
                </Card>
              ))}
            </Stack>
          )}

          {source.status === "error" && (
            <>
              <Alert variant="danger" role="alert">
                <Alert.Title>{labels.failedTitle}</Alert.Title>
                <Alert.Description>{labels.failedDescription}</Alert.Description>
              </Alert>
              <div>
                <Button variant="outline" onClick={onRetry}>
                  {labels.retry}
                </Button>
              </div>
            </>
          )}

          {source.status === "ready" && records.length === 0 && (
            <EmptyState>
              <EmptyState.Title>{labels.emptyTitle}</EmptyState.Title>
              <EmptyState.Description>{labels.emptyDescription}</EmptyState.Description>
              <EmptyState.Action>
                <Button variant="outline" onClick={onCreate}>
                  {labels.create}
                </Button>
              </EmptyState.Action>
            </EmptyState>
          )}

          {records.length > 0 && (
            <>
              <div className={styles.filters} role="search">
                <FormField id={`${id}-search`}>
                  <FormField.Label>{labels.search}</FormField.Label>
                  <FormField.Control asChild>
                    <Input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </FormField.Control>
                </FormField>
                <div className={styles.filter}>
                  <Text as="span" id={`${id}-status`}>
                    {labels.status}
                  </Text>
                  <Select
                    value={status}
                    onValueChange={(value) => setStatus(value as RecordStatus | "all")}
                  >
                    <Select.Trigger aria-labelledby={`${id}-status`}>
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      <Select.Item value="all">{labels.allStatuses}</Select.Item>
                      {(["active", "review", "archived"] as const).map((value) => (
                        <Select.Item key={value} value={value}>
                          {labels.statuses[value]}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                </div>
              </div>

              <Text as="span" role="status">
                {labels.results(visible.length)}
              </Text>

              {visible.length === 0 ? (
                <EmptyState>
                  <EmptyState.Title>{labels.noMatchTitle}</EmptyState.Title>
                  <EmptyState.Description>{labels.noMatchDescription}</EmptyState.Description>
                  <EmptyState.Action>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQuery("");
                        setStatus("all");
                        title.current?.focus();
                      }}
                    >
                      {labels.clear}
                    </Button>
                  </EmptyState.Action>
                </EmptyState>
              ) : (
                <Stack as="ul">
                  {visible.map((record) => (
                    <li key={record.id}>
                      <Card>
                        <Card.Header>
                          <div className={styles.record}>
                            <Heading level={2}>
                              <Link href={record.href}>{record.name}</Link>
                            </Heading>
                            <DropdownMenu>
                              <DropdownMenu.Trigger aria-label={labels.actions(record.name)}>
                                <span aria-hidden="true">•••</span>
                              </DropdownMenu.Trigger>
                              <DropdownMenu.Content align="end">
                                <DropdownMenu.Item onSelect={() => onRename(record)}>
                                  {labels.rename}
                                </DropdownMenu.Item>
                                {record.status === "archived" ? (
                                  <DropdownMenu.Item
                                    onSelect={() => onStatusChange(record, "active")}
                                  >
                                    {labels.restore}
                                  </DropdownMenu.Item>
                                ) : (
                                  <DropdownMenu.Item
                                    onSelect={() => {
                                      setArchived(record);
                                      onStatusChange(record, "archived");
                                    }}
                                  >
                                    {labels.archive}
                                  </DropdownMenu.Item>
                                )}
                              </DropdownMenu.Content>
                            </DropdownMenu>
                          </div>
                          <Card.Description>{record.summary}</Card.Description>
                        </Card.Header>
                        <Card.Content>
                          <Cluster>
                            <Badge variant={statusTone[record.status]}>
                              {labels.statuses[record.status]}
                            </Badge>
                            <Text as="span">{labels.updated(record.updated)}</Text>
                          </Cluster>
                        </Card.Content>
                      </Card>
                    </li>
                  ))}
                </Stack>
              )}
            </>
          )}
        </Stack>
      </Container>

      <Toast.Viewport aria-label={labels.notifications}>
        {archived && (
          <Toast.Root key={archived.id} onOpenChange={closeToast}>
            <Toast.Title>{labels.archivedToast(archived.name)}</Toast.Title>
            <Toast.Action
              altText={labels.undo}
              onClick={() => {
                // Undo returns the status the record had, not a default one.
                onStatusChange(archived, archived.status);
                closeToast();
              }}
            >
              {labels.undo}
            </Toast.Action>
            <Toast.Close>{labels.close}</Toast.Close>
          </Toast.Root>
        )}
      </Toast.Viewport>
    </Toast.Provider>
  );
}
