import type { ComponentType } from "react";

import { ActionsScreen } from "./Actions";
import { DayScreen } from "./Day";
import { FeedbackScreen } from "./Feedback";
import { FormsScreen } from "./Forms";
import { IconsScreen } from "./Icons";
import { LayoutScreen } from "./Layout";
import { OverlaysScreen } from "./Overlays";
import { ProjectScreen } from "./Project";
import { SupportScreen } from "./Support";
import { TypeScreen } from "./Type";

interface Screen {
  id: string;
  title: string;
  summary: string;
  Component: ComponentType;
}

export const SCREENS = [
  {
    id: "day",
    title: "Evening entry",
    summary: "A whole screen: form, sheet, validation, saving, and undo.",
    Component: DayScreen,
  },
  {
    id: "actions",
    title: "Actions",
    summary: "Buttons, links, and pressable cards in every state.",
    Component: ActionsScreen,
  },
  {
    id: "forms",
    title: "Forms",
    summary: "Text, numbers, choices, ranges, and their errors.",
    Component: FormsScreen,
  },
  {
    id: "overlays",
    title: "Overlays",
    summary: "Dialog, bottom sheet, option sheet, and toast.",
    Component: OverlaysScreen,
  },
  {
    id: "feedback",
    title: "Feedback",
    summary: "Alerts, progress, loading, and empty states.",
    Component: FeedbackScreen,
  },
  {
    id: "type",
    title: "Typography",
    summary: "Headings, text, handwriting, and three scripts.",
    Component: TypeScreen,
  },
  {
    id: "layout",
    title: "Layout",
    summary: "Stacks, clusters, cards, sections, and tabs.",
    Component: LayoutScreen,
  },
  {
    id: "icons",
    title: "Icons",
    summary: "The fifty shared names, drawn by this system.",
    Component: IconsScreen,
  },
  {
    id: "project",
    title: "Project component",
    summary: "A component one product owns, next to the system.",
    Component: ProjectScreen,
  },
  {
    id: "support",
    title: "Support",
    summary: "What each contract does here, from the shipped manifest.",
    Component: SupportScreen,
  },
] as const satisfies readonly Screen[];

export type ScreenId = (typeof SCREENS)[number]["id"];
