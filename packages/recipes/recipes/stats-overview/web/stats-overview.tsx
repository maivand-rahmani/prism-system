"use client";

import * as React from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Heading,
  Metric,
  Select,
  Skeleton,
  Stack,
  Text,
  Timeline,
} from "prism:system";
import styles from "./stats-overview.module.css";

/** Values arrive formatted: units, digits, and rounding belong to the product. */
export interface StatsData {
  metrics: {
    id: string;
    label: string;
    value: string;
    change?: { text: string; direction: "better" | "worse" | "same" };
  }[];
  shares: { id: string; label: string; value: string; percent: string }[];
  events: { id: string; title: string; dateTime: string; time: string; detail?: string }[];
}

export type StatsSource =
  | { status: "loading"; previous?: StatsData }
  | { status: "error" }
  | { status: "ready"; data: StatsData | null };

export const statsOverviewLabels = {
  title: "Statistics",
  period: "Period",
  shares: "Where the time went",
  events: "Latest events",
  better: "Better",
  worse: "Worse",
  same: "No change",
  loading: "Loading the numbers…",
  emptyTitle: "No numbers for this period yet",
  emptyDescription: "They appear after the first saved day.",
  emptyAction: "Plan a day",
  failedTitle: "The numbers did not load",
  failedDescription: "Your records are safe. Try again.",
  retry: "Try again",
};
export type StatsOverviewLabels = typeof statsOverviewLabels;

const changeTone = { better: "success", worse: "warning", same: "outline" } as const;

export function StatsOverview({
  source,
  periods,
  period,
  onPeriodChange,
  onRetry,
  planHref,
  labels = statsOverviewLabels,
}: {
  source: StatsSource;
  periods: { value: string; label: string }[];
  period: string;
  onPeriodChange: (period: string) => void;
  onRetry: () => void;
  planHref: string;
  labels?: StatsOverviewLabels;
}) {
  const id = React.useId();
  const loading = source.status === "loading";
  const data = source.status === "ready" ? source.data : loading ? (source.previous ?? null) : null;

  return (
    <Container as="main" className={styles.page}>
      <Stack aria-busy={loading}>
        <div className={styles.header}>
          <Heading level={1}>{labels.title}</Heading>
          <div className={styles.period}>
            <Text as="span" id={`${id}-period`}>
              {labels.period}
            </Text>
            <Select value={period} onValueChange={onPeriodChange}>
              <Select.Trigger aria-labelledby={`${id}-period`}>
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                {periods.map((option) => (
                  <Select.Item key={option.value} value={option.value}>
                    {option.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
        </div>

        {loading && <Text role="status">{labels.loading}</Text>}
        {loading && !data && (
          <div className={styles.metrics}>
            {[1, 2, 3, 4].map((key) => (
              <Card key={key} padding="md">
                <Stack>
                  <Skeleton />
                  <Skeleton />
                </Stack>
              </Card>
            ))}
          </div>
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
        {source.status === "ready" && !data && (
          <EmptyState>
            <EmptyState.Title>{labels.emptyTitle}</EmptyState.Title>
            <EmptyState.Description>{labels.emptyDescription}</EmptyState.Description>
            <EmptyState.Action>
              <Button asChild>
                <a href={planHref}>{labels.emptyAction}</a>
              </Button>
            </EmptyState.Action>
          </EmptyState>
        )}
        {data && <StatsContent data={data} id={id} labels={labels} />}
      </Stack>
    </Container>
  );
}

function StatsContent({
  data,
  id,
  labels,
}: {
  data: StatsData;
  id: string;
  labels: StatsOverviewLabels;
}) {
  return (
    <>
      <div className={styles.metrics}>
        {data.metrics.map((metric) => (
          <Metric key={metric.id}>
            <Metric.Label>{metric.label}</Metric.Label>
            <Metric.Value>{metric.value}</Metric.Value>
            {metric.change && (
              <Metric.Description className={styles.change}>
                {metric.change.text}
                <Badge size="sm" variant={changeTone[metric.change.direction]}>
                  {labels[metric.change.direction]}
                </Badge>
              </Metric.Description>
            )}
          </Metric>
        ))}
      </div>

      <div className={styles.panels}>
        <Card>
          <Card.Header>
            <Heading level={2} id={`${id}-shares`}>
              {labels.shares}
            </Heading>
          </Card.Header>
          <Card.Content>
            <Stack as="ul" aria-labelledby={`${id}-shares`}>
              {data.shares.map((share) => (
                <li key={share.id} className={styles.share}>
                  <Text as="span">{share.label}</Text>
                  <Text as="span">{share.value}</Text>
                  <Badge variant="outline">{share.percent}</Badge>
                </li>
              ))}
            </Stack>
          </Card.Content>
        </Card>

        <Card>
          <Card.Header>
            <Heading level={2} id={`${id}-events`}>
              {labels.events}
            </Heading>
          </Card.Header>
          <Card.Content>
            <Timeline aria-labelledby={`${id}-events`}>
              {data.events.map((event) => (
                <Timeline.Item key={event.id}>
                  <Timeline.Time dateTime={event.dateTime}>{event.time}</Timeline.Time>
                  <Timeline.Title>{event.title}</Timeline.Title>
                  {event.detail && <Timeline.Description>{event.detail}</Timeline.Description>}
                </Timeline.Item>
              ))}
            </Timeline>
          </Card.Content>
        </Card>
      </div>
    </>
  );
}
