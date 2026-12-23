export type WeekStreakVariant = "plain" | "card";
export type WeekStreakSize = "sm" | "md";

/** `rest` is a planned day off; it neither breaks nor extends the streak. */
export type WeekStreakStatus = "done" | "missed" | "rest" | "upcoming";

export interface WeekStreakDay {
  id: string;
  /** Short visible label, for example "Mon". */
  label: string;
  /** Full name read by assistive technology, for example "Monday, 4 May". */
  name: string;
  status: WeekStreakStatus;
  /** Marks today. At most one day is current. */
  current?: boolean;
}

/** Props that mean the same on every platform. */
export interface WeekStreakSharedProps {
  /** Names the group for assistive technology, for example "Reading, this week". */
  label: string;
  days: readonly WeekStreakDay[];
  variant?: WeekStreakVariant;
  size?: WeekStreakSize;
  /** Makes every day pressable. Without it the component only shows the week. */
  onDaySelect?: (day: WeekStreakDay) => void;
  /** Words read after the day's name. Pass them translated. */
  statusLabels?: Readonly<Record<WeekStreakStatus, string>>;
}
