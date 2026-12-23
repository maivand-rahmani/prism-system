"use client";

import * as React from "react";
import {
  Alert,
  AlertDialog,
  Badge,
  Button,
  Checkbox,
  Container,
  EmptyState,
  Heading,
  Pagination,
  SearchField,
  Skeleton,
  Stack,
  Table,
  Text,
} from "prism:system";
import { ArrowDownIcon, ArrowUpIcon } from "prism:system/icons";
import styles from "./data-table.module.css";

export interface TableRow {
  id: string;
  name: string;
  status: { text: string; tone: "success" | "warning" | "danger" | "secondary" };
  date: { dateTime: string; text: string };
  /** Formatted for reading; sorting happens where the numbers are. */
  amount: string;
}

export type SortKey = "name" | "date" | "amount";
export interface Sort {
  key: SortKey;
  direction: "ascending" | "descending";
}

/** What the address says: the product turns it into a request and back. */
export interface TableQuery {
  search: string;
  sort: Sort;
  page: number;
}

export type TableSource =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; rows: TableRow[]; pages: number };

export const dataTableLabels = {
  title: "Expenses",
  description: "Expenses of the selected month",
  search: "Search",
  clearSearch: "Clear the search",
  selectAll: "Select every row on this page",
  selectRow: (name: string) => `Select ${name}`,
  selected: (count: number) => `${count} selected`,
  remove: "Delete",
  removeTitle: (count: number) => `Delete ${count === 1 ? "1 expense" : `${count} expenses`}?`,
  removeDescription: "They disappear from every report. This cannot be undone.",
  cancel: "Cancel",
  name: "Name",
  status: "Status",
  date: "Date",
  amount: "Amount",
  pages: "Pages of expenses",
  previous: "Previous",
  next: "Next",
  page: (page: number) => `Page ${page}`,
  pageNumber: (page: number) => String(page),
  loading: "Loading the expenses…",
  emptyTitle: "No expenses here",
  emptyDescription: "Nothing matches the search, or the month is still empty.",
  failedTitle: "The expenses did not load",
  failedDescription: "Check the connection and try again.",
  retry: "Try again",
};
export type DataTableLabels = typeof dataTableLabels;

export function DataTable({
  source,
  query,
  queryHref,
  onQueryChange,
  onRemove,
  onRetry,
  labels = dataTableLabels,
}: {
  source: TableSource;
  query: TableQuery;
  /** The address of a query, so a page link opens in a new tab and can be shared. */
  queryHref: (query: TableQuery) => string;
  onQueryChange: (query: TableQuery) => void;
  onRemove: (ids: string[]) => void;
  onRetry: () => void;
  labels?: DataTableLabels;
}) {
  const id = React.useId();
  const [selected, setSelected] = React.useState<ReadonlySet<string>>(new Set());
  const rows = source.status === "ready" ? source.rows : [];
  // A row that left the page is no longer chosen, so nobody deletes what they cannot see.
  const chosen = rows.filter((row) => selected.has(row.id)).map((row) => row.id);

  const toggle = (ids: string[], on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const rowId of ids) {
        if (on) next.add(rowId);
        else next.delete(rowId);
      }
      return next;
    });

  const headProps = { sort: query.sort, onSort: (sort: Sort) => onQueryChange({ ...query, sort }) };

  return (
    <Container as="main" className={styles.page}>
      <Stack>
        <Heading level={1} id={`${id}-title`}>
          {labels.title}
        </Heading>

        <div className={styles.toolbar}>
          <div className={styles.search}>
            <SearchField
              label={labels.search}
              clearLabel={labels.clearSearch}
              value={query.search}
              onValueChange={(search) => onQueryChange({ ...query, search, page: 1 })}
            />
          </div>
          <Text as="span" role="status">
            {chosen.length > 0 ? labels.selected(chosen.length) : ""}
          </Text>
          <AlertDialog>
            <AlertDialog.Trigger disabled={chosen.length === 0}>
              {labels.remove}
            </AlertDialog.Trigger>
            <AlertDialog.Content>
              <AlertDialog.Header>
                <AlertDialog.Title>{labels.removeTitle(chosen.length)}</AlertDialog.Title>
                <AlertDialog.Description>{labels.removeDescription}</AlertDialog.Description>
              </AlertDialog.Header>
              <AlertDialog.Footer>
                <AlertDialog.Cancel>{labels.cancel}</AlertDialog.Cancel>
                <AlertDialog.Action
                  onClick={() => {
                    onRemove(chosen);
                    toggle(chosen, false);
                  }}
                >
                  {labels.remove}
                </AlertDialog.Action>
              </AlertDialog.Footer>
            </AlertDialog.Content>
          </AlertDialog>
        </div>

        {source.status === "loading" && (
          <Stack aria-busy="true">
            <Text role="status">{labels.loading}</Text>
            {[1, 2, 3, 4, 5].map((key) => (
              <Skeleton key={key} />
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
              <Button onClick={onRetry}>{labels.retry}</Button>
            </div>
          </>
        )}

        {source.status === "ready" && rows.length === 0 && (
          <EmptyState>
            <EmptyState.Title>{labels.emptyTitle}</EmptyState.Title>
            <EmptyState.Description>{labels.emptyDescription}</EmptyState.Description>
          </EmptyState>
        )}

        {source.status === "ready" && rows.length > 0 && (
          <>
            <div
              className={styles.scroll}
              role="region"
              aria-labelledby={`${id}-title`}
              tabIndex={0}
            >
              <Table className={styles.table}>
                <Table.Caption>{labels.description}</Table.Caption>
                <Table.Header>
                  <Table.Row>
                    <Table.Head scope="col" className={styles.check}>
                      <Checkbox
                        aria-label={labels.selectAll}
                        checked={
                          chosen.length === rows.length
                            ? true
                            : chosen.length > 0
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={(on) =>
                          toggle(
                            rows.map((row) => row.id),
                            on === true,
                          )
                        }
                      />
                    </Table.Head>
                    <SortableHead {...headProps} name="name" label={labels.name} />
                    <Table.Head scope="col">{labels.status}</Table.Head>
                    <SortableHead {...headProps} name="date" label={labels.date} />
                    <SortableHead
                      {...headProps}
                      name="amount"
                      label={labels.amount}
                      className={styles.amount}
                    />
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {rows.map((row) => (
                    <Table.Row
                      key={row.id}
                      data-state={selected.has(row.id) ? "selected" : undefined}
                    >
                      <Table.Cell>
                        <Checkbox
                          aria-label={labels.selectRow(row.name)}
                          checked={selected.has(row.id)}
                          onCheckedChange={(on) => toggle([row.id], on === true)}
                        />
                      </Table.Cell>
                      <Table.Head scope="row">{row.name}</Table.Head>
                      <Table.Cell>
                        <Badge variant={row.status.tone}>{row.status.text}</Badge>
                      </Table.Cell>
                      <Table.Cell>
                        <time dateTime={row.date.dateTime}>{row.date.text}</time>
                      </Table.Cell>
                      <Table.Cell className={styles.amount}>{row.amount}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            </div>
            {source.pages > 1 && (
              <Pages pages={source.pages} query={query} queryHref={queryHref} labels={labels} />
            )}
          </>
        )}
      </Stack>
    </Container>
  );
}

function SortableHead({
  name,
  label,
  sort,
  onSort,
  className,
}: {
  name: SortKey;
  label: string;
  className?: string;
  sort: Sort;
  onSort: (sort: Sort) => void;
}) {
  const active = sort.key === name;
  const Arrow = sort.direction === "ascending" ? ArrowUpIcon : ArrowDownIcon;
  return (
    <Table.Head scope="col" className={className} aria-sort={active ? sort.direction : undefined}>
      <Button
        variant="link"
        size="sm"
        className={styles.sort}
        rightIcon={active ? <Arrow aria-hidden="true" /> : undefined}
        onClick={() =>
          onSort({
            key: name,
            direction: active && sort.direction === "ascending" ? "descending" : "ascending",
          })
        }
      >
        {label}
      </Button>
    </Table.Head>
  );
}

function Pages({
  pages,
  query,
  queryHref,
  labels,
}: {
  pages: number;
  query: TableQuery;
  queryHref: (query: TableQuery) => string;
  labels: DataTableLabels;
}) {
  const href = (page: number) => queryHref({ ...query, page });
  return (
    <Pagination aria-label={labels.pages}>
      <Pagination.List>
        {query.page > 1 && (
          <Pagination.Item>
            <Pagination.Previous href={href(query.page - 1)}>{labels.previous}</Pagination.Previous>
          </Pagination.Item>
        )}
        {Array.from({ length: pages }, (_value, index) => index + 1).map((page) => (
          <Pagination.Item key={page}>
            {page === query.page ? (
              <Pagination.Current aria-current="page" aria-label={labels.page(page)}>
                {labels.pageNumber(page)}
              </Pagination.Current>
            ) : (
              <Pagination.Link href={href(page)} aria-label={labels.page(page)}>
                {labels.pageNumber(page)}
              </Pagination.Link>
            )}
          </Pagination.Item>
        ))}
        {query.page < pages && (
          <Pagination.Item>
            <Pagination.Next href={href(query.page + 1)}>{labels.next}</Pagination.Next>
          </Pagination.Item>
        )}
      </Pagination.List>
    </Pagination>
  );
}
