import * as React from "react";
import type { RegisteredSystem } from "../registry";
import { withParts } from "./system-theme";

/**
 * State matrix on top of the Showcase specimens.
 *
 * A specimen shows the default form of a component. This file only adds the
 * states the specimens do not show: variants, sizes, disabled, invalid, busy,
 * and described fields. Studio previews them and the Quality harness checks them. It uses the shared contract alone, so the same
 * scenario runs unchanged against every registered system.
 */
export type Scenario = { id: string; node: React.ReactNode };
type StateFactory = (component: React.ElementType, system: RegisteredSystem) => Scenario[];

const PIXEL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>');

const noop = () => {};

function published(system: RegisteredSystem, name: string, kind: "variants" | "sizes") {
  return system.manifest.components[name]?.[kind] ?? [];
}

/** The invalid/disabled/read-only trio shared by text-like native fields. */
function fieldStates(name: string, value: string, options: { readOnly?: boolean } = {}) {
  return (Component: React.ElementType): Scenario[] => [
    {
      id: "invalid",
      node: <Component aria-label={`${name} invalid`} defaultValue={value} invalid />,
    },
    {
      id: "disabled",
      node: <Component aria-label={`${name} disabled`} defaultValue={value} disabled />,
    },
    ...(options.readOnly === false
      ? []
      : [
          {
            id: "readonly",
            node: <Component aria-label={`${name} read only`} defaultValue={value} readOnly />,
          },
        ]),
  ];
}

export const states: Record<string, StateFactory> = {
  Button: (Button, system) => [
    ...published(system, "Button", "variants").map((variant) => ({
      id: `variant-${variant}`,
      node: (
        <Button type="button" variant={variant}>
          {variant}
        </Button>
      ),
    })),
    ...published(system, "Button", "sizes").map((size) => ({
      id: `size-${size}`,
      node: (
        <Button type="button" size={size} aria-label={`Size ${size}`}>
          {size === "icon" ? "+" : size}
        </Button>
      ),
    })),
    {
      id: "disabled",
      node: (
        <Button type="button" disabled>
          Unavailable
        </Button>
      ),
    },
    {
      id: "loading",
      node: (
        <Button type="button" loading>
          Save changes
        </Button>
      ),
    },
    {
      id: "as-link",
      node: (
        <Button asChild>
          <a href="#target">Open project</a>
        </Button>
      ),
    },
  ],
  Input: (Input, system) => [
    ...published(system, "Input", "sizes").map((size) => ({
      id: `size-${size}`,
      node: <Input size={size} aria-label={`Input ${size}`} placeholder={`${size} input`} />,
    })),
    ...fieldStates("Input", "Northstar")(Input),
    {
      id: "adornments",
      node: (
        <Input
          aria-label="Budget"
          defaultValue="1200"
          startAdornment={<span aria-hidden="true">€</span>}
          endAdornment={<span aria-hidden="true">/mo</span>}
        />
      ),
    },
  ],
  Textarea: fieldStates("Textarea", "A longer note."),
  Card: (Card, system) =>
    published(system, "Card", "variants").map((variant) => ({
      id: `variant-${variant}`,
      node: (
        <Card variant={variant}>
          <span>{variant} surface</span>
        </Card>
      ),
    })),
  Badge: (Badge, system) => [
    ...published(system, "Badge", "variants").map((variant) => ({
      id: `variant-${variant}`,
      node: <Badge variant={variant}>{variant}</Badge>,
    })),
    { id: "dot", node: <Badge dot>Live</Badge> },
  ],
  Checkbox: (Checkbox) => [
    { id: "unchecked", node: <Checkbox aria-label="Unchecked" /> },
    { id: "checked", node: <Checkbox aria-label="Checked" defaultChecked /> },
    { id: "mixed", node: <Checkbox aria-label="Mixed" checked="indeterminate" /> },
    { id: "invalid", node: <Checkbox aria-label="Invalid" invalid /> },
    { id: "disabled", node: <Checkbox aria-label="Disabled" disabled /> },
    { id: "disabled-checked", node: <Checkbox aria-label="Disabled on" disabled defaultChecked /> },
  ],
  RadioGroup: (Component) => {
    const Radio = withParts(Component, "Item");
    return [
      {
        id: "disabled-item",
        node: (
          <Radio aria-label="Plan" defaultValue="team">
            <Radio.Item aria-label="Solo" value="solo">
              Solo
            </Radio.Item>
            <Radio.Item aria-label="Studio" value="studio" disabled>
              Studio
            </Radio.Item>
            <Radio.Item aria-label="Team" value="team">
              Team
            </Radio.Item>
          </Radio>
        ),
      },
    ];
  },
  Switch: (Switch) => [
    { id: "off", node: <Switch aria-label="Off" /> },
    { id: "on", node: <Switch aria-label="On" defaultChecked /> },
    { id: "disabled", node: <Switch aria-label="Disabled" disabled /> },
  ],
  Select: (Component) => {
    const Select = withParts(Component, "Trigger", "Value", "Content", "Item");
    const options = (
      <Select.Content>
        <Select.Item value="one">One</Select.Item>
        <Select.Item value="two" disabled>
          Two
        </Select.Item>
        <Select.Item value="three">Three</Select.Item>
      </Select.Content>
    );
    return [
      {
        id: "placeholder",
        node: (
          <Select>
            <Select.Trigger aria-label="Select placeholder">
              <Select.Value placeholder="Choose one" />
            </Select.Trigger>
            {options}
          </Select>
        ),
      },
      {
        id: "invalid",
        node: (
          <Select defaultValue="one" invalid>
            <Select.Trigger aria-label="Select invalid" invalid>
              <Select.Value>One</Select.Value>
            </Select.Trigger>
            {options}
          </Select>
        ),
      },
      {
        id: "disabled",
        node: (
          <Select defaultValue="one" disabled>
            <Select.Trigger aria-label="Select disabled">
              <Select.Value>One</Select.Value>
            </Select.Trigger>
            {options}
          </Select>
        ),
      },
    ];
  },
  Tabs: (Component) => {
    const Tabs = withParts(Component, "List", "Trigger", "Content");
    return [
      {
        id: "disabled-tab",
        node: (
          <Tabs defaultValue="first">
            <Tabs.List aria-label="Tabs with a disabled entry">
              <Tabs.Trigger value="first">First</Tabs.Trigger>
              <Tabs.Trigger value="second" disabled>
                Second
              </Tabs.Trigger>
              <Tabs.Trigger value="third">Third</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="first">First panel</Tabs.Content>
            <Tabs.Content value="second">Second panel</Tabs.Content>
            <Tabs.Content value="third">Third panel</Tabs.Content>
          </Tabs>
        ),
      },
    ];
  },
  Combobox: (Component) => {
    const Combobox = withParts(Component, "Input", "Content", "Item");
    return [
      {
        id: "required-form",
        node: (
          <form
            data-testid="combobox-form"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              event.currentTarget.dataset.submitted = String(data.get("fruit"));
            }}
          >
            <Combobox name="fruit" required requiredMessage="Choose a fruit from the list.">
              <Combobox.Input aria-label="Fruit" placeholder="Choose a fruit" />
              <Combobox.Content aria-label="Fruit options">
                <Combobox.Item value="apple">Apple</Combobox.Item>
                <Combobox.Item value="banana" disabled>
                  Banana
                </Combobox.Item>
                <Combobox.Item value="cherry">Cherry</Combobox.Item>
              </Combobox.Content>
            </Combobox>
            <button type="submit" data-harness-control>
              Submit fruit
            </button>
          </form>
        ),
      },
    ];
  },
  DatePicker: fieldStates("Date", "2026-10-14"),
  NumberField: fieldStates("Number", "4"),
  Slider: fieldStates("Slider", "40", { readOnly: false }),
  FileUpload: (FileUpload) => [
    { id: "invalid", node: <FileUpload aria-label="File invalid" invalid /> },
    { id: "disabled", node: <FileUpload aria-label="File disabled" disabled /> },
  ],
  FormField: (Component, system) => {
    const Field = withParts(Component, "Label", "Control", "Description", "Error");
    const Input = system.components.Input as React.ElementType;
    return [
      {
        id: "described-error",
        node: (
          <Field id="quality-email" required invalid>
            <Field.Label>Work email</Field.Label>
            <Field.Control asChild>
              <Input type="email" defaultValue="maya@" />
            </Field.Control>
            <Field.Description>Used for sign-in only.</Field.Description>
            <Field.Error>Enter a full address.</Field.Error>
          </Field>
        ),
      },
      {
        id: "disabled",
        node: (
          <Field id="quality-disabled" disabled>
            <Field.Label>Workspace id</Field.Label>
            <Field.Control asChild>
              <Input defaultValue="northstar" />
            </Field.Control>
          </Field>
        ),
      },
    ];
  },
  Alert: (Component, system) => {
    const Alert = withParts(Component, "Title", "Description");
    return published(system, "Alert", "variants").map((variant) => ({
      id: `variant-${variant}`,
      node: (
        <Alert variant={variant}>
          <Alert.Title>{variant}</Alert.Title>
          <Alert.Description>What happened and what to do next.</Alert.Description>
        </Alert>
      ),
    }));
  },
  Progress: (Progress) => [
    { id: "indeterminate", node: <Progress aria-label="Working" /> },
    { id: "complete", node: <Progress aria-label="Finished" value={100} max={100} /> },
  ],
  Toast: (Component) => {
    const Toast = withParts(
      Component,
      "Provider",
      "Viewport",
      "Root",
      "Title",
      "Description",
      "Action",
      "Close",
    );
    return [
      {
        id: "timed",
        node: <TimedToast Toast={Toast} />,
      },
    ];
  },
  Accordion: (Component) => {
    const Accordion = withParts(Component, "Item", "Header", "Trigger", "Content");
    return [
      {
        id: "three-items",
        node: (
          <Accordion type="single" collapsible>
            {["Alpha", "Beta", "Gamma"].map((label) => (
              <Accordion.Item key={label} value={label} disabled={label === "Beta"}>
                <Accordion.Header>
                  <Accordion.Trigger>{label}</Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content>{label} details</Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion>
        ),
      },
    ];
  },
  Avatar: (Component) => {
    const Avatar = withParts(Component, "Image", "Fallback");
    return [
      {
        id: "image",
        node: (
          <Avatar aria-label="Ari Lane">
            <Avatar.Image src={PIXEL} alt="" />
            <Avatar.Fallback>AL</Avatar.Fallback>
          </Avatar>
        ),
      },
    ];
  },
  ListBox: (Component) => {
    const ListBox = withParts(Component, "Option");
    return [
      {
        id: "multiple-error",
        node: (
          <ListBox label="Days" multiple defaultValue={["mon"]} error="Choose at least two days.">
            <ListBox.Option value="mon">Monday</ListBox.Option>
            <ListBox.Option value="tue">Tuesday</ListBox.Option>
          </ListBox>
        ),
      },
    ];
  },
  TimeField: (TimeField) => [
    {
      id: "error",
      node: <TimeField label="End time" defaultValue="08:00" error="End after the start time." />,
    },
    { id: "disabled", node: <TimeField label="Locked time" defaultValue="08:00" disabled /> },
  ],
  SearchField: (SearchField) => [
    { id: "error", node: <SearchField label="Query" defaultValue="??" error="Use letters." /> },
    { id: "empty", node: <SearchField label="Empty search" placeholder="Search" /> },
  ],
  CheckboxGroup: (Component) => {
    const Group = withParts(Component, "Item");
    return [
      {
        id: "error",
        node: (
          <Group legend="Channels" required error="Choose at least one channel.">
            <Group.Item value="mail" label="Mail" description="Daily summary" />
            <Group.Item value="push" label="Push" />
          </Group>
        ),
      },
    ];
  },
  RangeSlider: (RangeSlider) => [
    {
      id: "error",
      node: (
        <RangeSlider
          label="Working hours"
          defaultValue={[8, 18]}
          min={0}
          max={24}
          error="Leave eight free hours."
        />
      ),
    },
  ],
  DateRangePicker: (DateRangePicker) => [
    {
      id: "error",
      node: (
        <DateRangePicker
          label="Trip"
          defaultValue={["2026-11-16", "2026-11-12"]}
          error="The end is before the start."
        />
      ),
    },
  ],
  Spinner: (Spinner, system) =>
    published(system, "Spinner", "sizes").map((size) => ({
      id: `size-${size}`,
      node: <Spinner size={size} label={`Loading ${size}`} />,
    })),
  FileDropzone: (FileDropzone) => [
    {
      id: "error",
      node: <FileDropzone label="Contract" error="Attach a PDF." accept=".pdf" />,
    },
  ],
  Text: (Text, system) =>
    published(system, "Text", "variants").map((variant) => ({
      id: `variant-${variant}`,
      node: <Text variant={variant}>A readable line in the {variant} variant.</Text>,
    })),
  Heading: (Heading) =>
    [1, 2, 3].map((level) => ({
      id: `level-${level}`,
      node: <Heading level={level}>Heading level {level}</Heading>,
    })),
};

type ToastParts = Record<
  "Provider" | "Viewport" | "Root" | "Title" | "Description" | "Action" | "Close",
  React.ElementType
>;

/** A toast that auto-dismisses after 1200 ms, for the pause-on-hover contract. */
function TimedToast({ Toast }: { Toast: ToastParts }) {
  const [shown, setShown] = React.useState(false);
  return (
    <div>
      <button type="button" data-harness-control onClick={() => setShown(true)}>
        Show timed toast
      </button>
      <Toast.Provider duration={1200}>
        <Toast.Viewport aria-label="Timed notifications">
          <Toast.Root open={shown} onOpenChange={setShown} data-testid="timed-toast">
            <Toast.Title>Draft restored</Toast.Title>
            <Toast.Description>You can undo this.</Toast.Description>
            <Toast.Action altText="Undo restore" onClick={noop}>
              Undo
            </Toast.Action>
            <Toast.Close aria-label="Close timed notification">×</Toast.Close>
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>
    </div>
  );
}
