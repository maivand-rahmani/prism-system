/**
 * The shared component vocabulary.
 *
 * This module is the single source of the canonical component names, their
 * order, their requirement on the web contract, and their one-line purpose.
 * `@prism-system/ui-core`, the manifest generator, and every reader derive from
 * it instead of repeating the list. It says nothing about availability: a
 * component is available only when an installed system's manifest declares it.
 */

/** The single current numeric component contract version. */
export const CONTRACT_VERSION = /** @type {const} */ (4);

/** The twenty-nine names every web design system must implement, in canonical order. */
export const REQUIRED_COMPONENTS = Object.freeze(
  /** @type {const} */ ([
    "Button",
    "Input",
    "Textarea",
    "Card",
    "Badge",
    "Checkbox",
    "RadioGroup",
    "Switch",
    "Select",
    "Tabs",
    "Dialog",
    "DropdownMenu",
    "Tooltip",
    "Separator",
    "Heading",
    "Text",
    "Link",
    "Container",
    "Stack",
    "FormField",
    "Center",
    "Cluster",
    "Sidebar",
    "AspectRatio",
    "Combobox",
    "DatePicker",
    "NumberField",
    "Slider",
    "FileUpload",
  ]),
);

/** The thirty-one optional component names, in canonical order. */
export const OPTIONAL_COMPONENTS = Object.freeze(
  /** @type {const} */ ([
    "Grid",
    "Section",
    "Fieldset",
    "Alert",
    "Progress",
    "Skeleton",
    "Toast",
    "Accordion",
    "Avatar",
    "Breadcrumbs",
    "Pagination",
    "Table",
    "Metric",
    "DescriptionList",
    "Timeline",
    "Meter",
    "EmptyState",
    "Popover",
    "AlertDialog",
    "ToggleGroup",
    "Toolbar",
    "TagGroup",
    "ListBox",
    "TreeView",
    "TimeField",
    "SearchField",
    "CheckboxGroup",
    "RangeSlider",
    "DateRangePicker",
    "Spinner",
    "FileDropzone",
  ]),
);

/** Every canonical component name: required first, then optional. */
export const COMPONENT_NAMES = Object.freeze(
  /** @type {const} */ ([...REQUIRED_COMPONENTS, ...OPTIONAL_COMPONENTS]),
);

/** @typedef {(typeof REQUIRED_COMPONENTS)[number]} RequiredComponentName */
/** @typedef {(typeof OPTIONAL_COMPONENTS)[number]} OptionalComponentName */
/** @typedef {(typeof COMPONENT_NAMES)[number]} ComponentName */

/** @type {ReadonlySet<string>} */
const COMPONENT_NAME_SET = new Set(COMPONENT_NAMES);

/**
 * Whether a value is a canonical component name.
 *
 * @param {unknown} value
 * @returns {value is ComponentName}
 */
export function isComponentName(value) {
  return typeof value === "string" && COMPONENT_NAME_SET.has(value);
}

/**
 * One-line purpose of every component, shared by catalogs, CLI, and MCP.
 *
 * @type {Readonly<Record<ComponentName, string>>}
 */
export const COMPONENT_SUMMARIES = Object.freeze({
  Button: "Triggers an action; carries loading, icon, and full-width states.",
  Input: "Single-line text entry with optional adornments.",
  Textarea: "Multi-line text entry.",
  Card: "Grouped surface with header, content, and footer parts.",
  Badge: "Short status or category label.",
  Checkbox: "Binary or indeterminate choice.",
  RadioGroup: "Exactly one choice from a visible set.",
  Switch: "Immediate on/off setting.",
  Select: "One choice from a list opened on demand.",
  Tabs: "Switches between sibling panels.",
  Dialog: "Modal surface that interrupts the current task.",
  DropdownMenu: "List of actions opened from a trigger.",
  Tooltip: "Supplementary hint for a control.",
  Separator: "Divides groups of content.",
  Heading: "Section title with an explicit semantic level.",
  Text: "Body and inline copy.",
  Link: "Navigates to a destination.",
  Container: "Centers content and limits its width.",
  Stack: "One-dimensional flow of items.",
  FormField: "Binds a label, control, help text, and error.",
  Center: "Centers its content.",
  Cluster: "Wrapping inline group of small items.",
  Sidebar: "Side region next to the main content.",
  AspectRatio: "Keeps a width-to-height proportion.",
  Combobox: "Text entry that filters and selects an option.",
  DatePicker: "Single calendar date entry.",
  NumberField: "Numeric entry.",
  Slider: "Value chosen along a continuous range.",
  FileUpload: "Chooses files from the device.",
  Grid: "Two-dimensional layout on system tokens.",
  Section: "Page section with a title and its own rhythm.",
  Fieldset: "Group of related fields with a legend.",
  Alert: "Inline message with a semantic tone.",
  Progress: "Known or indeterminate task progress.",
  Skeleton: "Placeholder while content loads.",
  Toast: "Brief, temporary notification.",
  Accordion: "Sections that expand and collapse.",
  Avatar: "Person image or initials.",
  Breadcrumbs: "Path through a page hierarchy.",
  Pagination: "Moves through pages of a data set.",
  Table: "Tabular data presentation.",
  Metric: "Compact figure with a label and context.",
  DescriptionList: "Term and description pairs.",
  Timeline: "Ordered sequence of events.",
  Meter: "Measured value within a known range.",
  EmptyState: "Explains that there is no data yet and what to do next.",
  Popover: "Interactive panel anchored to an element.",
  AlertDialog: "Modal confirmation of a consequential action.",
  ToggleGroup: "Set of pressable options, single or multiple.",
  Toolbar: "Group of actions with shared navigation.",
  TagGroup: "Collection of removable tags.",
  ListBox: "Visible list with single or multiple selection.",
  TreeView: "Hierarchical list with expansion.",
  TimeField: "Time of day entry.",
  SearchField: "Query entry with clearing.",
  CheckboxGroup: "Several choices from a visible set.",
  RangeSlider: "Lower and upper bound of a range.",
  DateRangePicker: "Start and end date entry.",
  Spinner: "Named indicator of pending work.",
  FileDropzone: "Chooses files by input or drag and drop.",
});

/**
 * The canonical capability-category inventory generated into every web
 * manifest. Categories are scoped, not exhaustive, and are never an
 * availability list.
 */
export const CAPABILITY_CATEGORIES = Object.freeze({
  composition: Object.freeze({
    required: Object.freeze(
      /** @type {const} */ (["Container", "Stack", "Center", "Cluster", "Sidebar", "AspectRatio"]),
    ),
    optional: Object.freeze(/** @type {const} */ (["Grid", "Section"])),
  }),
  forms: Object.freeze({
    required: Object.freeze(
      /** @type {const} */ ([
        "FormField",
        "Combobox",
        "DatePicker",
        "NumberField",
        "Slider",
        "FileUpload",
      ]),
    ),
    optional: Object.freeze(/** @type {const} */ ([])),
  }),
  "data-display": Object.freeze({
    required: Object.freeze(/** @type {const} */ ([])),
    optional: Object.freeze(
      /** @type {const} */ ([
        "Table",
        "Pagination",
        "Progress",
        "Metric",
        "DescriptionList",
        "Timeline",
        "Meter",
        "EmptyState",
      ]),
    ),
  }),
});

/** @typedef {keyof typeof CAPABILITY_CATEGORIES} CapabilityCategory */

/** Canonical capability-category keys, in generation order. */
export const CAPABILITY_CATEGORY_KEYS = Object.freeze(
  /** @type {CapabilityCategory[]} */ (Object.keys(CAPABILITY_CATEGORIES)),
);
