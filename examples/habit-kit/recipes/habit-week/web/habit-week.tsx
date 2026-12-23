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
  Skeleton,
  Stack,
  Text,
} from "prism:system";
import {
  WeekStreak,
  type WeekStreakDay,
  type WeekStreakSharedProps,
  type WeekStreakStatus,
} from "@prism-examples/habit-kit";
import styles from "./habit-week.module.css";

export interface Habit {
  id: string;
  name: string;
  days: WeekStreakDay[];
}

export type HabitSource =
  { status: "loading" } | { status: "error" } | { status: "ready"; habits: Habit[] };

export const habitWeekLabels = {
  title: "Habits this week",
  kept: (done: number, planned: number) => `${done} of ${planned} days`,
  week: (habit: string) => `${habit}: press a day to change it`,
  add: "Add a habit",
  loading: "Loading the habits…",
  emptyTitle: "No habits yet",
  emptyDescription: "Start with one small thing you can do every day.",
  failedTitle: "The habits did not load",
  failedDescription: "The marks you made are safe. Try again.",
  retry: "Try again",
  notSavedTitle: "The last mark was not saved",
  notSavedDescription: "The day is back to its old status. Press it once more.",
  statuses: undefined as WeekStreakSharedProps["statusLabels"],
};
export type HabitWeekLabels = typeof habitWeekLabels;

export function HabitWeek({
  source,
  addHref,
  onMark,
  onRetry,
  labels = habitWeekLabels,
}: {
  source: HabitSource;
  addHref: string;
  /** Save one day. Reject to put the old status back. */
  onMark: (habitId: string, dayId: string, status: WeekStreakStatus) => Promise<void>;
  onRetry: () => void;
  labels?: HabitWeekLabels;
}) {
  return (
    <Container as="main" className={styles.page}>
      <Stack>
        <div className={styles.title}>
          <Heading level={1}>{labels.title}</Heading>
          <Button asChild variant="outline">
            <a href={addHref}>{labels.add}</a>
          </Button>
        </div>
        {source.status === "loading" && (
          <Stack aria-busy="true">
            <Text role="status">{labels.loading}</Text>
            {[1, 2].map((key) => (
              <Card key={key} padding="md">
                <Skeleton />
                <Skeleton />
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
              <Button onClick={onRetry}>{labels.retry}</Button>
            </div>
          </>
        )}
        {source.status === "ready" && source.habits.length === 0 && (
          <EmptyState>
            <EmptyState.Title>{labels.emptyTitle}</EmptyState.Title>
            <EmptyState.Description>{labels.emptyDescription}</EmptyState.Description>
          </EmptyState>
        )}
        {source.status === "ready" && source.habits.length > 0 && (
          <HabitCards habits={source.habits} onMark={onMark} labels={labels} />
        )}
      </Stack>
    </Container>
  );
}

function HabitCards({
  habits,
  onMark,
  labels,
}: {
  habits: Habit[];
  onMark: (habitId: string, dayId: string, status: WeekStreakStatus) => Promise<void>;
  labels: HabitWeekLabels;
}) {
  const id = React.useId();
  // Marks show at once; `marks` holds only what differs from the loaded data.
  const [marks, setMarks] = React.useState<Record<string, WeekStreakStatus>>({});
  const [notSaved, setNotSaved] = React.useState(false);

  async function mark(habitId: string, day: WeekStreakDay) {
    const key = `${habitId}/${day.id}`;
    const before = day.status;
    const status: WeekStreakStatus = before === "done" ? "missed" : "done";
    setNotSaved(false);
    setMarks((current) => ({ ...current, [key]: status }));
    try {
      await onMark(habitId, day.id, status);
    } catch {
      setMarks((current) => ({ ...current, [key]: before }));
      setNotSaved(true);
    }
  }

  return (
    <>
      {notSaved && (
        <Alert variant="warning" role="alert">
          <Alert.Title>{labels.notSavedTitle}</Alert.Title>
          <Alert.Description>{labels.notSavedDescription}</Alert.Description>
        </Alert>
      )}
      <div className={styles.habits}>
        {habits.map((habit) => {
          const days = habit.days.map((day) => ({
            ...day,
            status: marks[`${habit.id}/${day.id}`] ?? day.status,
          }));
          const done = days.filter((day) => day.status === "done").length;
          const planned = days.filter((day) => day.status !== "rest").length;
          return (
            <section key={habit.id} aria-labelledby={`${id}-${habit.id}`}>
              <Card>
                <Card.Header>
                  <div className={styles.title}>
                    <Heading level={2} id={`${id}-${habit.id}`}>
                      {habit.name}
                    </Heading>
                    <Badge variant={done === planned ? "success" : "outline"}>
                      {labels.kept(done, planned)}
                    </Badge>
                  </div>
                </Card.Header>
                <Card.Content>
                  <WeekStreak
                    label={labels.week(habit.name)}
                    days={days}
                    statusLabels={labels.statuses}
                    onDaySelect={(day) => mark(habit.id, day)}
                  />
                </Card.Content>
              </Card>
            </section>
          );
        })}
      </div>
    </>
  );
}
