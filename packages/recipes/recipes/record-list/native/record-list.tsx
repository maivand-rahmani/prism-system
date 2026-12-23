import * as React from "react";
import { usePrismTheme } from "@prism-system/native-core";
import { AccessibilityInfo, FlatList, Platform, View } from "react-native";
import {
  Alert,
  Badge,
  Button,
  Card,
  Cluster,
  Container,
  Dialog,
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

const statuses = ["active", "review", "archived"] as const;
const statusTone = { active: "success", review: "warning", archived: "secondary" } as const;

/** Fills a screen whose safe areas and keyboard the product already handles. */
export function RecordList({
  source,
  onOpen,
  onCreate,
  onRename,
  onStatusChange,
  onRetry,
  labels = recordListLabels,
}: {
  source: RecordSource;
  /** Navigate to the record's own screen. */
  onOpen: (href: string) => void;
  onCreate: () => void;
  onRename: (record: ListRecord) => void;
  /** Change the record right away and roll back in the product if the server refuses. */
  onStatusChange: (record: ListRecord, status: RecordStatus) => void;
  onRetry: () => void;
  labels?: RecordListLabels;
}) {
  const { spacing } = usePrismTheme().tokens;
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

  const archive = (record: ListRecord) => {
    setArchived(record);
    onStatusChange(record, "archived");
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(labels.archivedToast(record.name));
    }
  };

  const header = (
    <Stack style={{ marginBottom: spacing.semantic.stack }}>
      <Heading level={1}>{labels.title}</Heading>
      {source.status === "loading" && (
        <Stack aria-busy>
          <Text accessibilityLiveRegion="polite">{labels.loading}</Text>
          {[1, 2, 3].map((key) => (
            <Card key={key}>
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
          <Button variant="outline" onPress={onRetry}>
            {labels.retry}
          </Button>
        </>
      )}
      {source.status === "ready" && records.length === 0 && (
        <EmptyState>
          <EmptyState.Title>{labels.emptyTitle}</EmptyState.Title>
          <EmptyState.Description>{labels.emptyDescription}</EmptyState.Description>
          <EmptyState.Action>
            <Button variant="outline" onPress={onCreate}>
              {labels.create}
            </Button>
          </EmptyState.Action>
        </EmptyState>
      )}
      {records.length > 0 && (
        <>
          <Button onPress={onCreate}>{labels.create}</Button>
          <FormField>
            <FormField.Label>{labels.search}</FormField.Label>
            <FormField.Control>
              <Input
                autoCorrect={false}
                returnKeyType="search"
                value={query}
                onChangeText={setQuery}
              />
            </FormField.Control>
          </FormField>
          <FormField>
            <FormField.Label>{labels.status}</FormField.Label>
            <FormField.Control>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as RecordStatus | "all")}
              >
                <Select.Trigger />
                <Select.Content title={labels.status}>
                  <Select.Item value="all">{labels.allStatuses}</Select.Item>
                  {statuses.map((value) => (
                    <Select.Item key={value} value={value}>
                      {labels.statuses[value]}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </FormField.Control>
          </FormField>
          <Text accessibilityLiveRegion="polite">{labels.results(visible.length)}</Text>
        </>
      )}
    </Stack>
  );

  const noMatch = (
    <EmptyState>
      <EmptyState.Title>{labels.noMatchTitle}</EmptyState.Title>
      <EmptyState.Description>{labels.noMatchDescription}</EmptyState.Description>
      <EmptyState.Action>
        <Button
          variant="outline"
          onPress={() => {
            setQuery("");
            setStatus("all");
          }}
        >
          {labels.clear}
        </Button>
      </EmptyState.Action>
    </EmptyState>
  );

  return (
    <Toast.Provider duration={null}>
      <View style={{ flex: 1 }}>
        <Container style={{ flex: 1 }}>
          <FlatList
            data={visible}
            keyExtractor={({ id }) => id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: spacing.semantic.section }}
            ItemSeparatorComponent={Gap}
            ListHeaderComponent={header}
            ListEmptyComponent={records.length > 0 ? noMatch : undefined}
            renderItem={({ item }) => (
              <RecordCard
                record={item}
                onOpen={onOpen}
                onRename={onRename}
                onArchive={archive}
                onRestore={(record) => onStatusChange(record, "active")}
                labels={labels}
              />
            )}
          />
        </Container>
        <Toast.Viewport>
          {archived && (
            <Toast.Root key={archived.id} onOpenChange={() => setArchived(null)}>
              <Toast.Title>{labels.archivedToast(archived.name)}</Toast.Title>
              <Toast.Action
                onPress={() => {
                  // Undo returns the status the record had, not a default one.
                  onStatusChange(archived, archived.status);
                  setArchived(null);
                }}
              >
                {labels.undo}
              </Toast.Action>
              <Toast.Close accessibilityLabel={labels.close} />
            </Toast.Root>
          )}
        </Toast.Viewport>
      </View>
    </Toast.Provider>
  );
}

function Gap() {
  return <View style={{ height: usePrismTheme().tokens.spacing.semantic.stack }} />;
}

/** A phone has no hover or right click, so the actions open in a sheet named after the record. */
function RecordCard({
  record,
  onOpen,
  onRename,
  onArchive,
  onRestore,
  labels,
}: {
  record: ListRecord;
  onOpen: (href: string) => void;
  onRename: (record: ListRecord) => void;
  onArchive: (record: ListRecord) => void;
  onRestore: (record: ListRecord) => void;
  labels: RecordListLabels;
}) {
  const [open, setOpen] = React.useState(false);
  const act = (action: (record: ListRecord) => void) => () => {
    setOpen(false);
    action(record);
  };
  return (
    <Card>
      <Card.Header>
        <Link href={record.href} onNavigate={onOpen}>
          {record.name}
        </Link>
        <Card.Description>{record.summary}</Card.Description>
      </Card.Header>
      <Card.Content>
        <Cluster>
          <Badge variant={statusTone[record.status]}>{labels.statuses[record.status]}</Badge>
          <Text>{labels.updated(record.updated)}</Text>
        </Cluster>
        <Dialog open={open} onOpenChange={setOpen}>
          <Dialog.Trigger accessibilityLabel={labels.actions(record.name)}>•••</Dialog.Trigger>
          <Dialog.Content presentation="sheet">
            <Dialog.Header>
              <Dialog.Title>{record.name}</Dialog.Title>
            </Dialog.Header>
            <Stack>
              <Button variant="outline" onPress={act(onRename)}>
                {labels.rename}
              </Button>
              {record.status === "archived" ? (
                <Button variant="outline" onPress={act(onRestore)}>
                  {labels.restore}
                </Button>
              ) : (
                <Button variant="outline" onPress={act(onArchive)}>
                  {labels.archive}
                </Button>
              )}
              <Dialog.Close>{labels.close}</Dialog.Close>
            </Stack>
          </Dialog.Content>
        </Dialog>
      </Card.Content>
    </Card>
  );
}
