# WeekStreak

Shows which days of a week a habit was kept. It is for a personal streak, not for a
calendar or a schedule.

```tsx
import { WeekStreak } from "@prism-examples/habit-kit";

<WeekStreak
  label="Reading, this week"
  days={[
    { id: "mon", label: "Mon", name: "Monday", status: "done" },
    { id: "tue", label: "Tue", name: "Tuesday", status: "upcoming", current: true },
  ]}
/>;
```

The same import works on the web and in React Native.

| Prop           | Type                               | Default   | Meaning                                   |
| -------------- | ---------------------------------- | --------- | ----------------------------------------- |
| `label`        | `string`                           |           | Names the group for assistive technology. |
| `days`         | `readonly WeekStreakDay[]`         |           | Days in display order.                    |
| `variant`      | `"plain" \| "card"`                | `"plain"` | `card` adds a raised surface.             |
| `size`         | `"sm" \| "md"`                     | `"md"`    | Size of the marks and text.               |
| `onDaySelect`  | `(day) => void`                    |           | Makes every day pressable.                |
| `statusLabels` | `Record<WeekStreakStatus, string>` | English   | Translated words for the status of a day. |

A status is `done`, `missed`, `rest`, or `upcoming`. Each one has its own mark, so it does
not depend on color. The product computes the statuses; the component does not know dates.
