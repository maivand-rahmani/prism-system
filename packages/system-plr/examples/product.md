# Product components example

```tsx
import * as React from "react";
import { Heading, Text } from "@prism-system/ui-system-plr";
import {
  AccentTile,
  accentFor,
  BookIcon,
  DayStrip,
  ListRow,
  PageFlip,
  Paper,
  SkyScene,
  TimeBar,
  type DayStripDay,
} from "@prism-system/ui-system-plr/product";
import "@prism-system/ui-system-plr/styles.css";

const days: readonly DayStripDay[] = [
  { key: "2026-12-22", weekday: "Tue", day: 22, label: "Tuesday, 22 December", progress: 1 },
  { key: "2026-12-23", weekday: "Wed", day: 23, label: "Wednesday, 23 December", today: true },
];

export function DayExample() {
  const [day, setDay] = React.useState("2026-12-23");
  return (
    <>
      <SkyScene size="hero" timeZone="Europe/Berlin">
        <Text>Good morning</Text>
        <Heading level={1} size="display">
          Wednesday
        </Heading>
      </SkyScene>
      <DayStrip aria-label="Days" days={days} onDaySelect={setDay} selectedKey={day} />
      <PageFlip pageKey={day}>
        <Paper variant="spread">
          <ListRow
            leading={
              <AccentTile accent={accentFor("reading")}>
                <BookIcon />
              </AccentTile>
            }
            title="Reading"
            trailing="30 min"
          />
          <TimeBar
            label="Planned"
            legend
            segments={[
              { key: "reading", label: "Reading", value: 30, accent: accentFor("reading") },
            ]}
            total={1440}
          />
        </Paper>
      </PageFlip>
    </>
  );
}
```

The product owns the dates, the texts, and which day is open.
