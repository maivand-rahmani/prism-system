/**
 * What the shared contract expects of each component on each platform.
 *
 * This is the contract side only: which components belong to the agreed native
 * base set, which are optional, which do not exist by design, and where the
 * behavior deliberately differs from the web. Whether a particular system
 * implements a component on a platform is answered only by the generated
 * manifest of that platform's package.
 */
import { COMPONENT_NAMES, REQUIRED_COMPONENTS } from "./components.js";

/** @import { ComponentName } from "./components.js" */

/** The platforms a design-system package may target. */
export const PLATFORMS = Object.freeze(/** @type {const} */ (["web", "native"]));

/** @typedef {(typeof PLATFORMS)[number]} Platform */

/**
 * The expectation for a component on native: `core` is part of the agreed
 * native base set, `optional` is implemented only when a system needs it, and
 * `none` does not exist on native by design.
 *
 * @typedef {"core" | "optional" | "none"} NativeLevel
 */

/**
 * How native behavior relates to the web contract: `shared` applies the shared
 * semantic props and states unchanged, `adapted` keeps the purpose but differs
 * for the reason given in `note`, and `none` is not available.
 *
 * @typedef {"shared" | "adapted" | "none"} NativeParity
 */

/**
 * @typedef {Readonly<{ level: NativeLevel, parity: NativeParity, note?: string }>} NativeExpectation
 */

/** The agreed native base set, in canonical order. */
export const NATIVE_CORE_COMPONENTS = Object.freeze(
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
    "Separator",
    "Heading",
    "Text",
    "Link",
    "Container",
    "Stack",
    "FormField",
    "Center",
    "Cluster",
    "AspectRatio",
    "NumberField",
    "Slider",
    "Section",
    "Alert",
    "Progress",
    "Skeleton",
    "Toast",
    "Avatar",
    "EmptyState",
    "Spinner",
  ]),
);

/** @typedef {(typeof NATIVE_CORE_COMPONENTS)[number]} NativeCoreComponentName */

/** @typedef {Pick<NativeExpectation, "parity" | "note">} ParityDeclaration */

/** @type {ParityDeclaration} */
const shared = Object.freeze({ parity: "shared" });

/**
 * @param {string} note
 * @returns {ParityDeclaration}
 */
const adapted = (note) => Object.freeze({ parity: "adapted", note });

/**
 * @param {string} note
 * @returns {ParityDeclaration}
 */
const unsupported = (note) => Object.freeze({ parity: "none", note });

/** @type {Readonly<Record<ComponentName, ParityDeclaration>>} */
const NATIVE_PARITY = Object.freeze({
  Button: shared,
  Input: shared,
  Textarea: shared,
  Card: shared,
  Badge: shared,
  Checkbox: shared,
  RadioGroup: shared,
  Switch: shared,
  Select: adapted(
    "Opens a native sheet or modal list instead of an anchored listbox; typeahead does not exist on touch.",
  ),
  Tabs: adapted(
    "Selection is by touch or screen-reader action; arrow-key activation and `activationMode` are web-only.",
  ),
  Dialog: adapted(
    "Uses the platform modal. Hardware back closes it on Android; portals and pointer-outside callbacks are web-only.",
  ),
  DropdownMenu: adapted("Presented as an action sheet or anchored menu; submenus are web-only."),
  Tooltip: adapted(
    "There is no hover. A hint opens on long press and is never the only source of information.",
  ),
  Separator: shared,
  Heading: shared,
  Text: shared,
  Link: adapted(
    "Opens a URL or calls the product's router; there is no middle click or new-tab behavior.",
  ),
  Container: shared,
  Stack: shared,
  FormField: adapted(
    "Associates label, help, and error through accessibility props instead of DOM ids.",
  ),
  Center: shared,
  Cluster: shared,
  Sidebar: adapted(
    "Meaningful on tablets and in landscape; phones use a drawer or tab bar owned by the product's navigation.",
  ),
  AspectRatio: shared,
  Combobox: adapted("Search and options are shown in a sheet so the keyboard does not cover them."),
  DatePicker: adapted("Needs the platform date picker, a native module the application installs."),
  NumberField: adapted(
    "Uses a numeric keyboard; min, max, and step are enforced by the component, not the platform input.",
  ),
  Slider: adapted(
    "Reports a number through `onValueChange` instead of a DOM change event and exposes increment and decrement actions.",
  ),
  FileUpload: adapted(
    "Needs a document or image picker, a native module the application installs.",
  ),
  Grid: shared,
  Section: shared,
  Fieldset: shared,
  Alert: shared,
  Progress: shared,
  Skeleton: shared,
  Toast: adapted(
    "Announced through the accessibility API and positioned inside the safe area; there is no hover pause.",
  ),
  Accordion: shared,
  Avatar: shared,
  Breadcrumbs: adapted(
    "Rarely appropriate on phones, where the navigation header already shows the parent.",
  ),
  Pagination: adapted("Lists usually load on scroll; explicit pages remain available."),
  Table: adapted(
    "React Native has no table semantics. Rows are announced as grouped cells and wide tables scroll horizontally.",
  ),
  Metric: shared,
  DescriptionList: shared,
  Timeline: shared,
  Meter: shared,
  EmptyState: shared,
  Popover: adapted(
    "Anchored on tablets, presented as a sheet on phones; pointer-outside callbacks are web-only.",
  ),
  AlertDialog: adapted("Uses the platform modal and never closes on an outside press."),
  ToggleGroup: shared,
  Toolbar: adapted(
    "Roving focus is web-only; actions remain individually focusable by assistive technology.",
  ),
  TagGroup: shared,
  ListBox: shared,
  TreeView: adapted(
    "Expansion is exposed through accessibility state; tree keyboard navigation is web-only.",
  ),
  TimeField: adapted("Needs the platform time picker, a native module the application installs."),
  SearchField: adapted(
    "Submits from the keyboard's search key; the clear control is always a separate target.",
  ),
  CheckboxGroup: shared,
  RangeSlider: adapted("Each bound is a separate adjustable control."),
  DateRangePicker: adapted(
    "Needs the platform date picker, a native module the application installs.",
  ),
  Spinner: shared,
  FileDropzone: unsupported(
    "Files cannot be dragged onto a phone screen from another application. Use FileUpload.",
  ),
});

/** @type {ReadonlySet<string>} */
const NATIVE_CORE_SET = new Set(NATIVE_CORE_COMPONENTS);

/**
 * @param {ComponentName} name
 * @returns {NativeExpectation}
 */
function toExpectation(name) {
  const declaration = NATIVE_PARITY[name];
  const level =
    declaration.parity === "none" ? "none" : NATIVE_CORE_SET.has(name) ? "core" : "optional";
  return Object.freeze({ level, ...declaration });
}

/** The native expectation of every canonical component, in canonical order. */
export const NATIVE_EXPECTATIONS = Object.freeze(
  /** @type {Record<ComponentName, NativeExpectation>} */ (
    Object.fromEntries(COMPONENT_NAMES.map((name) => [name, toExpectation(name)]))
  ),
);

/** Every component a native package may declare, in canonical order. */
export const NATIVE_COMPONENTS = Object.freeze(
  COMPONENT_NAMES.filter((name) => NATIVE_EXPECTATIONS[name].level !== "none"),
);

/** @type {ReadonlySet<string>} */
const REQUIRED_NAME_SET = new Set(REQUIRED_COMPONENTS);

/**
 * The contract's expectation for one component on both platforms.
 *
 * @param {ComponentName} name
 * @returns {{ web: "required" | "optional", native: NativeExpectation }}
 */
export function platformExpectation(name) {
  return {
    web: REQUIRED_NAME_SET.has(name) ? "required" : "optional",
    native: NATIVE_EXPECTATIONS[name],
  };
}

/**
 * Environments in which a native component's behavior can be verified. A native
 * manifest lists, per component, only the ones that really ran.
 */
export const NATIVE_VERIFICATIONS = Object.freeze(
  /** @type {const} */ ([
    "types",
    "render",
    "ios-simulator",
    "android-emulator",
    "ios-device",
    "android-device",
  ]),
);

/** @typedef {(typeof NATIVE_VERIFICATIONS)[number]} NativeVerification */
