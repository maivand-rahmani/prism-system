import React from "react";
import { Text, usePaste } from "ink";
import {
  Badge,
  Button,
  MouseLayout,
  TextInput as RuneframeTextInput,
  useKeyHandler,
} from "runeframe";
import { displayValue } from "./utils/format.mjs";

export const h = React.createElement;

export function statusBadge(kind, label, key) {
  const variant =
    kind === "success"
      ? "success"
      : kind === "warning"
        ? "warning"
        : kind === "error"
          ? "error"
          : kind === "info"
            ? "info"
            : "neutral";
  // The gap keeps the status word apart from whatever follows it on the line.
  return h(
    MouseLayout,
    { key, marginRight: 1, flexShrink: 0 },
    h(Badge, { variant, compact: true }, label.toUpperCase()),
  );
}

export function line(children, props = {}) {
  return h(MouseLayout, { ...props, flexDirection: "row" }, children);
}

export function paragraph(children, props = {}) {
  return h(MouseLayout, { ...props, flexDirection: "column" }, children);
}

export function rule(label, key) {
  return h(
    MouseLayout,
    { key, marginY: 1 },
    label
      ? h(Text, { dimColor: true }, `── ${label} ──`)
      : h(Text, { dimColor: true }, "────────────────────────"),
  );
}

export function Heading({ children, compact = false }) {
  return h(Text, { bold: true, color: "cyan" }, compact ? children.toUpperCase() : children);
}

export function KeyButton({
  shortcut,
  label,
  onActivate,
  variant = "default",
  outlined = false,
  compact = false,
  active = false,
  disabled = false,
}) {
  const buttonVariant = active ? "primary" : variant;
  return h(
    MouseLayout,
    {
      marginRight: 1,
      marginBottom: outlined && !compact ? 1 : 0,
      flexShrink: 0,
      ...(outlined
        ? {
            borderStyle: "round",
            borderTop: !compact,
            borderBottom: !compact,
            borderColor: disabled ? "gray" : buttonVariant === "primary" ? "cyan" : "gray",
            backgroundColor: buttonVariant === "primary" && !disabled ? "blue" : "black",
            paddingX: compact ? 0 : 1,
          }
        : {}),
    },
    h(Button, { variant: buttonVariant, disabled, onActivate }, [
      h(Text, { key: "label", bold: true }, label),
      h(Text, { key: "shortcut", dimColor: true }, `  (${shortcut})`),
    ]),
  );
}

export function keyValue(label, value, { compact = false, key } = {}) {
  return paragraph(
    compact
      ? [
          h(Text, { key: "label", color: "cyan", bold: true }, `${label}  `),
          h(Text, { key: "value", wrap: "wrap" }, displayValue(value)),
        ]
      : [
          h(Text, { key: "label", color: "cyan", bold: true }, `${label}  `),
          h(Text, { key: "value", wrap: "wrap" }, displayValue(value)),
        ],
    { key },
  );
}

export function catalogDetail(label, value, key) {
  return line(
    [
      h(Text, { key: "label", color: "cyan", bold: true }, `${label}  `),
      h(Text, { key: "value", wrap: "wrap" }, displayValue(value)),
    ],
    { key, flexWrap: "wrap" },
  );
}

/** Text that arrived in one piece, reduced to one printable line. */
export function pastedLine(text) {
  return text
    .replace(/\s*[\r\n]+\s*/g, " ")
    .replace(/\p{Cc}/gu, "")
    .trim();
}

/**
 * Runeframe's input accepts one character per event and drops everything longer,
 * so a pasted path or version, or very fast typing, would vanish without a word.
 */
export function TextInputCompat(props) {
  const { value, onChange, maxLength = Infinity } = props;
  const append = (text) => onChange?.(`${value}${text}`.slice(0, maxLength));
  usePaste((text) => append(pastedLine(text)));
  useKeyHandler(
    (event) => {
      const text = event.rawInput ?? "";
      if (event.ctrl || event.meta || text.length < 2 || /\p{Cc}/u.test(text)) return false;
      append(text);
      return true;
    },
    "textinput",
    { priority: 70 },
  );
  return h(RuneframeTextInput, props);
}
