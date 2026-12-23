import { Text } from "ink";
import { SYSTEM_TABS } from "../utils/constants.mjs";
import { helpSections } from "../utils/help-content.mjs";
import { Heading, h, line, paragraph } from "../primitives.mjs";
import { buildFooterActions } from "./footer.mjs";

const KEY_COLUMN = 18;

/** Keys of the screen the person came from, then the keys that work everywhere. */
export function renderHelp(props) {
  const { helpReturnView, project, activeTab, compact } = props;
  const onTabs = helpReturnView === "main" && project?.status === "connected";
  const tabLabel = SYSTEM_TABS.find((tab) => tab.id === activeTab)?.label;
  const sections = helpSections({
    actions: buildFooterActions({ ...props, view: helpReturnView, isInputView: false }),
    tabs: onTabs,
  });
  return paragraph([
    h(Heading, { key: "title" }, onTabs ? `Keys · ${tabLabel}` : "Keys"),
    h(
      Text,
      { key: "mouse", dimColor: true, wrap: "wrap" },
      "Every button, tab, and list row also works with a mouse click; the wheel scrolls.",
    ),
    ...sections.map((section) =>
      paragraph(
        [
          h(Text, { key: "title", color: "cyan", bold: true }, section.title),
          ...section.rows.map((row, index) =>
            line(
              [
                h(
                  Text,
                  { key: "keys", bold: true },
                  compact ? `${row.keys}  ` : `${row.keys.padEnd(KEY_COLUMN)} `,
                ),
                h(
                  Text,
                  { key: "label", dimColor: row.note !== null, wrap: "wrap" },
                  row.note === null ? row.label : `${row.label} (${row.note})`,
                ),
              ],
              { key: `row-${index}` },
            ),
          ),
        ],
        { key: section.title, marginTop: 1 },
      ),
    ),
    h(
      Text,
      { key: "safety", dimColor: true, wrap: "wrap" },
      "Nothing changes in the project until you confirm a previewed plan.",
    ),
  ]);
}
