import type * as React from "react";
import { useState } from "react";
import type * as ProductModule from "@prism-system/ui-system-plr/product";
import type { RegisteredSystem } from "./registry";

export type Product = typeof ProductModule;
type SceneProps = { product: Product; ui: RegisteredSystem["components"] };
type Scene = (props: SceneProps) => React.ReactNode;

const stack: React.CSSProperties = { display: "grid", gap: 16, justifyItems: "start" };
const column: React.CSSProperties = { display: "grid", gap: 16 };
const row: React.CSSProperties = { display: "flex", flexWrap: "wrap", gap: 16, alignItems: "end" };
/** Stands in for the window, so a bar that sticks to it stays inside the example. */
const screen: React.CSSProperties = { contain: "layout", position: "relative", blockSize: 220 };

const TODAY = "2026-12-23";
const segments = [
  { key: "reading", label: "Reading", value: 90, accent: "forest", valueText: "1 h 30 min" },
  { key: "work", label: "Work", value: 240, accent: "sky", valueText: "4 h" },
  { key: "sport", label: "Sport", value: 45, accent: "clay", valueText: "45 min" },
] as const;
const days = [
  { key: "2026-12-21", weekday: "Mon", day: 21, label: "Monday, 21 December", progress: 1 },
  { key: "2026-12-22", weekday: "Tue", day: 22, label: "Tuesday, 22 December", progress: 0.6 },
  { key: TODAY, weekday: "Wed", day: 23, label: "Wednesday, 23 December", today: true },
  { key: "2026-12-24", weekday: "Thu", day: 24, label: "Thursday, 24 December", disabled: true },
] as const;
const accents = ["forest", "sky", "clay", "honey", "plum", "teal", "rose", "slate"] as const;

function Navigation({ product: { NavItem, NavList, BookIcon, WeekIcon, ChartIcon } }: SceneProps) {
  return (
    <NavList aria-label="Sections">
      <NavItem active href="#today" icon={<BookIcon />}>
        Today
      </NavItem>
      <NavItem href="#week" icon={<WeekIcon />}>
        Week
      </NavItem>
      <NavItem href="#statistics" icon={<ChartIcon />}>
        Statistics
      </NavItem>
    </NavList>
  );
}

function BottomBar({ product }: SceneProps) {
  const { TabBar, TabBarAction, TabBarItem, BookIcon, WeekIcon, ChartIcon, PenIcon } = product;
  return (
    <div style={screen}>
      <TabBar aria-label="Main">
        <TabBarItem active href="#today" icon={<BookIcon />}>
          Today
        </TabBarItem>
        <TabBarItem href="#week" icon={<WeekIcon />}>
          Week
        </TabBarItem>
        <TabBarAction aria-label="Add an activity">
          <PenIcon />
        </TabBarAction>
        <TabBarItem href="#statistics" icon={<ChartIcon />}>
          Statistics
        </TabBarItem>
        <TabBarItem as="button" icon={<BookIcon />}>
          More
        </TabBarItem>
      </TabBar>
    </div>
  );
}

function CalendarScene({ product: { Calendar } }: SceneProps) {
  const [value, setValue] = useState(TODAY);
  return (
    <Calendar
      labels={{ previousMonth: "Previous month", nextMonth: "Next month" }}
      locale="en"
      marks={{ "2026-12-21": { accent: "forest", label: "all done" } }}
      max="2027-02-28"
      min="2026-11-05"
      onValueChange={setValue}
      today={TODAY}
      value={value}
    />
  );
}

function CalendarPopoverScene({ product: { CalendarPopover }, ui: { Button } }: SceneProps) {
  const [value, setValue] = useState(TODAY);
  return (
    <CalendarPopover
      label="Choose a day"
      labels={{ previousMonth: "Previous month", nextMonth: "Next month" }}
      locale="en"
      onValueChange={setValue}
      today={TODAY}
      value={value}
    >
      <Button type="button" variant="outline">
        {value}
      </Button>
    </CalendarPopover>
  );
}

function DayStripScene({ product: { DayStrip } }: SceneProps) {
  const [selected, setSelected] = useState(TODAY);
  return (
    <DayStrip aria-label="Days" days={days} onDaySelect={setSelected} selectedKey={selected} />
  );
}

function StepsScene({ product: { Steps } }: SceneProps) {
  const [current, setCurrent] = useState(1);
  return (
    <Steps
      aria-label="Set up a plan"
      current={current}
      onStepSelect={setCurrent}
      steps={[
        { key: "goal", label: "Goal" },
        { key: "days", label: "Days" },
        { key: "check", label: "Check" },
      ]}
    />
  );
}

function PageFlipScene({ product: { PageFlip, Paper }, ui: { Button, Input, Text } }: SceneProps) {
  const [page, setPage] = useState(1);
  return (
    <div style={column}>
      <PageFlip pageKey={page}>
        <Paper>
          <Text>Page {page}</Text>
          <Input aria-label={`Note on page ${page}`} />
        </Paper>
      </PageFlip>
      <div style={row}>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)} type="button">
          Previous page
        </Button>
        <Button onClick={() => setPage(page + 1)} type="button">
          Next page
        </Button>
      </div>
    </div>
  );
}

function SaveBarScene({ product: { SaveBar }, ui: { Button } }: SceneProps) {
  const [open, setOpen] = useState(true);
  return (
    <div style={screen}>
      <Button onClick={() => setOpen(true)} type="button" variant="outline">
        Change something
      </Button>
      <SaveBar message="You have unsaved changes" open={open}>
        <Button onClick={() => setOpen(false)} size="sm" type="button">
          Save
        </Button>
      </SaveBar>
    </div>
  );
}

function CelebrationScene({ product: { Celebration }, ui: { Button } }: SceneProps) {
  const [burst, setBurst] = useState(0);
  return (
    <div style={{ position: "relative" }}>
      <Button onClick={() => setBurst(burst + 1)} type="button">
        Celebrate
      </Button>
      <Celebration burst={burst} />
    </div>
  );
}

function AnimatedNumberScene({ product: { AnimatedNumber }, ui: { Button, Text } }: SceneProps) {
  const [value, setValue] = useState(120);
  return (
    <div style={stack}>
      <Text>
        <AnimatedNumber format={(number) => `${Math.round(number)} min`} value={value} />
      </Text>
      <Button onClick={() => setValue(value + 60)} type="button" variant="outline">
        Add an hour
      </Button>
    </div>
  );
}

function MascotScene({ product: { Mascot }, ui: { Button } }: SceneProps) {
  const moods = ["idle", "hello", "think", "write", "happy", "sleep", "oops"] as const;
  const [index, setIndex] = useState(0);
  const mood = moods[index % moods.length] ?? "idle";
  return (
    <div style={stack}>
      <Mascot label={`Rahmani, ${mood}`} mood={mood} />
      <Button onClick={() => setIndex(index + 1)} type="button" variant="outline">
        Next mood
      </Button>
    </div>
  );
}

/** One small composition per product component of System PLR, with its real public props. */
export const productScenarios: Readonly<Record<string, Scene>> = {
  AccentTile: ({ product: { AccentTile, BookIcon } }) => (
    <div style={row}>
      {accents.map((accent) => (
        <AccentTile accent={accent} key={accent}>
          <BookIcon />
        </AccentTile>
      ))}
      {accents.map((accent) => (
        <AccentTile accent={accent} key={accent} size="lg" tone="solid">
          R
        </AccentTile>
      ))}
    </div>
  ),
  AnimatedNumber: AnimatedNumberScene,
  AppBar: ({ product: { AppBar, BrandLogo }, ui: { Button } }) => (
    <AppBar>
      <div style={{ ...row, justifyContent: "space-between" }}>
        <BrandLogo size="sm" />
        <Button size="sm" type="button">
          Sign in
        </Button>
      </div>
    </AppBar>
  ),
  BookCover: ({ product: { BookCover } }) => (
    <div style={row}>
      <BookCover author="A. Reader" progress={0.4} title="The long road" />
      <BookCover accent="plum" title="A much longer title that needs several lines" />
    </div>
  ),
  BrandLogo: ({ product: { BrandLogo } }) => (
    <div style={row}>
      <BrandLogo size="sm" />
      <BrandLogo />
      <BrandLogo size="lg" />
      <BrandLogo compact />
    </div>
  ),
  BrandMark: ({ product: { BrandMark } }) => (
    <div style={row}>
      <BrandMark size={24} title="Plan Like Rahmani" />
      <BrandMark size={64} />
    </div>
  ),
  Calendar: CalendarScene,
  CalendarPopover: CalendarPopoverScene,
  Celebration: CelebrationScene,
  ChartLegend: ({ product: { ChartLegend } }) => <ChartLegend segments={segments} />,
  ColumnChart: ({ product: { ColumnChart } }) => (
    <ColumnChart
      columns={days.map((day, index) => ({
        key: day.key,
        label: day.weekday,
        description: day.label,
        highlighted: day.key === TODAY,
        segments: segments.slice(0, index),
      }))}
      label="Planned time by day"
    />
  ),
  DayPattern: ({ product: { DayPattern }, ui: { Text } }) => (
    <div style={column}>
      <DayPattern style={{ padding: 32 }}>
        <Text>Every block is one day</Text>
      </DayPattern>
      <DayPattern style={{ padding: 32 }} tone="mint">
        <Text>Every block is one day</Text>
      </DayPattern>
    </div>
  ),
  DayStrip: DayStripScene,
  Heatmap: ({ product: { Heatmap } }) => (
    <Heatmap
      cells={Array.from({ length: 35 }, (_, index) => ({
        key: String(index),
        label: `Day ${index + 1}`,
        value: index % 6 === 5 ? null : (index % 5) / 4,
        marked: index === 30,
      }))}
      label="Reading over five weeks"
    />
  ),
  Illustration: ({ product: { Illustration } }) => (
    <div style={row}>
      {(["book", "morning", "evening", "path", "shelf", "letter"] as const).map((name) => (
        <Illustration key={name} name={name} width={120} />
      ))}
    </div>
  ),
  ListRow: ({ product: { AccentTile, BookIcon, ListRow } }) => (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      <ListRow
        as="li"
        description="Two chapters before bed"
        leading={
          <AccentTile>
            <BookIcon />
          </AccentTile>
        }
        title="Reading"
        trailing="30 min"
      />
      <ListRow as="li" done title="A finished activity with a long name" trailing="1 h" />
    </ul>
  ),
  Mascot: MascotScene,
  NavItem: Navigation,
  NavList: Navigation,
  PageFlip: PageFlipScene,
  Paper: ({ product: { Paper }, ui: { Text } }) => (
    <div style={column}>
      {(["page", "spread", "note"] as const).map((variant) => (
        <Paper key={variant} variant={variant}>
          <Text>A {variant}</Text>
        </Paper>
      ))}
    </div>
  ),
  PaperBleed: ({ product: { Paper, PaperBleed, SkyScene }, ui: { Text } }) => (
    <Paper>
      <PaperBleed edge="top">
        <SkyScene minutes={600} size="band" sunrise={420} sunset={1140} />
      </PaperBleed>
      <Text>The picture reaches the edges of the page.</Text>
    </Paper>
  ),
  ProgressRing: ({ product: { ProgressRing } }) => (
    <div style={row}>
      <ProgressRing label="Today" value={3} max={4} valueText="3 of 4">
        3/4
      </ProgressRing>
      <ProgressRing accent="clay" label="Week" value={0} />
    </div>
  ),
  Reveal: ({ product: { Reveal }, ui: { Text } }) => (
    <div style={column}>
      {(["rise", "unfold", "fade"] as const).map((effect) => (
        <Reveal effect={effect} key={effect}>
          <Text>Eases in: {effect}</Text>
        </Reveal>
      ))}
    </div>
  ),
  Ribbon: ({ product: { Paper, Ribbon }, ui: { Text } }) => (
    <Paper style={{ position: "relative" }}>
      <Ribbon accent="clay" />
      <Text>A marked page</Text>
    </Paper>
  ),
  SaveBar: SaveBarScene,
  Sheet: ({ product: { Sheet }, ui: { Button, Text } }) => (
    <Sheet>
      <Sheet.Trigger asChild>
        <Button type="button">Open sheet</Button>
      </Sheet.Trigger>
      <Sheet.Content
        closeLabel="Close"
        description="Changes apply to today only."
        footer={
          <Sheet.Close asChild>
            <Button type="button">Done</Button>
          </Sheet.Close>
        }
        title="Edit the day"
      >
        <Text>Reading, 30 minutes</Text>
      </Sheet.Content>
    </Sheet>
  ),
  SkyScene: ({ product: { SkyScene }, ui: { Text } }) => (
    <div style={column}>
      <SkyScene minutes={600} size="hero" sunrise={420} sunset={1140}>
        <Text>Good morning</Text>
      </SkyScene>
      <SkyScene minutes={1380} size="card" sunrise={420} sunset={1140}>
        <Text>Good night</Text>
      </SkyScene>
    </div>
  ),
  Steps: StepsScene,
  TabBar: BottomBar,
  TabBarAction: BottomBar,
  TabBarItem: BottomBar,
  Tilt: ({ product: { Paper, Tilt }, ui: { Text } }) => (
    <Tilt>
      <Paper variant="note">
        <Text>Leans toward the pointer</Text>
      </Paper>
    </Tilt>
  ),
  TimeBar: ({ product: { TimeBar } }) => (
    <div style={column}>
      <TimeBar label="Planned" legend segments={segments} total={1440} />
      <TimeBar cells={24} label="Planned by hour" segments={segments} size="lg" total={1440} />
    </div>
  ),
};
