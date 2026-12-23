/**
 * Text of the keyboard help screen. The "this screen" part is built from the
 * same action list that draws the buttons, so help cannot drift from behavior.
 */

const NAVIGATION = Object.freeze([
  ["Tab / Shift+Tab", "Move between the buttons of a screen"],
  ["Enter / Space", "Press the focused button"],
  ["↑ / ↓", "Scroll, or move in a list"],
  ["Esc", "Go back, cancel, or clear a filter"],
  ["?", "Open or close this help"],
  ["q / Ctrl+C", "Exit"],
]);

const TABS = Object.freeze([
  ["1–6 or ← / →", "Switch tabs"],
  ["m", "Manage: switch, remove, skills, updates, recovery"],
]);

const row = ([keys, label]) => ({ keys, label, note: null });

/**
 * @param {{ actions?: { shortcut?: string, label: string, disabled?: boolean,
 *   disabledReason?: string | null }[], tabs?: boolean }} options
 * @returns {{ title: string, rows: { keys: string, label: string, note: string | null }[] }[]}
 */
export function helpSections({ actions = [], tabs = false } = {}) {
  const screen = actions
    .filter((action) => action.shortcut && action.key !== "open-manage")
    .map((action) => ({
      keys: action.shortcut,
      label: action.label,
      note: action.disabled ? (action.disabledReason ?? "Not available right now") : null,
    }));
  return [
    ...(screen.length > 0 ? [{ title: "ON THIS SCREEN", rows: screen }] : []),
    { title: "EVERYWHERE", rows: [...(tabs ? TABS : []), ...NAVIGATION].map(row) },
  ];
}
