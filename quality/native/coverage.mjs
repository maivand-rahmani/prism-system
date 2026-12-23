/**
 * What each check of `e2e.mjs` proves, by contract component.
 *
 * A native manifest may list `ios-simulator` or `android-emulator` for a
 * component only when a check here covers it; `coverage.test.mjs` compares them.
 * `drawn` components have nothing to operate, or were only seen on the
 * screenshots that a reviewer looks at.
 */
export const CHECKS = {
  launch: { behavior: ["Heading", "Text", "Badge", "Container"], drawn: ["Section", "Card"] },
  "a day is filled in and saved": {
    behavior: ["Checkbox", "Progress", "Button", "FormField", "Select", "Toast", "Alert"],
    drawn: ["Textarea", "Stack"],
  },
  "a slider follows the finger and lets the page scroll": { behavior: ["Slider"] },
  "a number field steps and accepts typing": { behavior: ["NumberField", "Input"] },
  "choices change and disabled ones do not": { behavior: ["Checkbox", "RadioGroup", "Switch"] },
  "a dialog blocks the screen and closes by its own ways": { behavior: ["Dialog"] },
  "a sheet moves above the keyboard and is dragged away": { behavior: ["Dialog", "Input"] },
  "a toast is swiped away or answered": { behavior: ["Toast"] },
  "buttons react, wait, and reach the touch target": {
    behavior: ["Button", "Card"],
    drawn: ["Link"],
  },
  "tabs switch and scroll": {
    behavior: ["Tabs"],
    drawn: ["Avatar", "Separator", "Cluster", "AspectRatio", "Center", "Section"],
  },
  "feedback states are drawn": {
    behavior: [],
    drawn: ["Alert", "Badge", "Progress", "Spinner", "Skeleton", "EmptyState"],
  },
  "three scripts are drawn": { behavior: [], drawn: ["Heading", "Text"] },
  "icons are drawn": { behavior: [] },
  "a project component follows the system": { behavior: [] },
  "the support list comes from the installed manifest": { behavior: [] },
  "the dark theme and right-to-left mirror the screen": {
    behavior: ["Switch", "Tabs", "NumberField", "Heading"],
  },
  "the largest text keeps every control readable": { behavior: ["Button"] },
  "landscape keeps content beside the cutout": { behavior: ["Container", "Input"] },
};

/** Components that at least one check used, measured, or showed for review. */
export function coveredComponents() {
  return new Set(
    Object.values(CHECKS).flatMap(({ behavior, drawn = [] }) => [...behavior, ...drawn]),
  );
}
