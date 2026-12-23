"use client";

import { Select, ToggleGroup } from "@prism-system/ui-system-a";
import type { ResolvedTokens } from "@prism-system/contract/tokens";
import * as React from "react";
import type { ThemeMode } from "../showcase-ui/system-theme";
import {
  listen,
  type FromPreview,
  type PreviewLocale,
  type PreviewState,
  type ScreenState,
  type ToPreview,
  type TokenUsage,
} from "./channel";
import type { Subject } from "./model/drafts";

export type PreviewOptions = {
  view: string;
  screenState: ScreenState;
  theme: ThemeMode;
  width: string;
  locale: PreviewLocale;
  textScale: number;
  compare: "draft" | "before" | "both";
  /** `base` for the starting version, otherwise the id of another system. */
  against: string;
};

export const INITIAL_OPTIONS: PreviewOptions = {
  view: "screen:today",
  screenState: "ready",
  theme: "light",
  width: "fit",
  locale: "en",
  textScale: 1,
  compare: "draft",
  against: "base",
};

const SCREEN_OPTIONS = [
  ["screen:today", "Dashboard"],
  ["screen:inbox", "List"],
  ["screen:settings", "Form"],
  ["screen:sign-in", "Sign in"],
] as const;

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
    >
      {options.map(([id, text]) => (
        <ToggleGroup.Item key={id} value={id}>
          {text}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup>
  );
}

function Picker({
  label,
  value,
  groups,
  onChange,
}: {
  label: string;
  value: string;
  groups: { title?: string; options: readonly (readonly [string, string])[] }[];
  onChange: (value: string) => void;
}) {
  const current = groups.flatMap((group) => group.options).find(([id]) => id === value);
  return (
    <Select value={value} onValueChange={onChange}>
      <Select.Trigger size="sm" aria-label={label}>
        <Select.Value>{current?.[1] ?? value}</Select.Value>
      </Select.Trigger>
      <Select.Content>
        {groups.map((group, index) => (
          <Select.Group key={group.title ?? index}>
            {group.title && <Select.Label>{group.title}</Select.Label>}
            {group.options.map(([id, text]) => (
              <Select.Item key={id} value={id}>
                {text}
              </Select.Item>
            ))}
          </Select.Group>
        ))}
      </Select.Content>
    </Select>
  );
}

export function PreviewPane({
  subject,
  subjects,
  tokens,
  baseTokens,
  components,
  projectComponents,
  options,
  onOptions,
  highlight,
  onUsage,
  onMissingFonts,
}: {
  subject: Subject;
  subjects: Subject[];
  tokens: ResolvedTokens | null;
  baseTokens: ResolvedTokens;
  components: string[];
  projectComponents: { id: string; name: string }[];
  options: PreviewOptions;
  onOptions: (options: PreviewOptions) => void;
  highlight: string[];
  onUsage: (usage: TokenUsage) => void;
  onMissingFonts: (fonts: string[]) => void;
}) {
  const set = <K extends keyof PreviewOptions>(key: K, value: PreviewOptions[K]) =>
    onOptions({ ...options, [key]: value });
  const rival =
    options.against === "base"
      ? null
      : (subjects.find((item) => item.id === options.against && item.id !== subject.id) ?? null);
  const shared = {
    theme: options.theme,
    locale: options.locale,
    textScale: options.textScale,
    view: options.view,
    screenState: options.screenState,
  };
  const draft: PreviewState = { ...shared, systemId: subject.previewId, tokens, highlight };
  const before: PreviewState = rival
    ? { ...shared, systemId: rival.previewId, tokens: null, highlight: [] }
    : { ...shared, systemId: subject.previewId, tokens: baseTokens, highlight: [] };
  const beforeTitle = rival ? rival.name : subject.baseLabel;
  const frames = React.useRef(new Set<HTMLIFrameElement>());
  const isScreen = options.view.startsWith("screen:");
  return (
    <section className="studio-preview" aria-label="Preview">
      <div className="studio-preview-bar">
        <Picker
          label="What to preview"
          value={options.view}
          onChange={(view) => set("view", view)}
          groups={[
            { title: "Screens", options: SCREEN_OPTIONS },
            { title: "Components", options: [["components", "All components"]] },
            {
              title: "Project components",
              options: projectComponents.map(({ id, name }) => [`component:${id}`, name] as const),
            },
            {
              title: "One component",
              options: components.map((name) => [`component:${name}`, name] as const),
            },
          ]}
        />
        {isScreen && (
          <Picker
            label="Screen state"
            value={options.screenState}
            onChange={(state) => set("screenState", state as ScreenState)}
            groups={[
              {
                options: [
                  ["ready", "Ready"],
                  ["loading", "Loading"],
                  ["empty", "Empty"],
                  ["error", "Error"],
                ],
              },
            ]}
          />
        )}
        <Choice
          label="Compare"
          value={options.compare}
          onChange={(compare) => set("compare", compare)}
          options={[
            ["draft", "Draft"],
            ["before", "Before"],
            ["both", "Both"],
          ]}
        />
        {options.compare !== "draft" && (
          <Picker
            label="Compare with"
            value={rival ? rival.id : "base"}
            onChange={(against) => set("against", against)}
            groups={[
              { options: [["base", subject.baseLabel]] },
              {
                title: "Another system",
                options: subjects
                  .filter((item) => item.id !== subject.id && !item.isNew)
                  .map((item) => [item.id, item.name] as const),
              },
            ]}
          />
        )}
        <span className="studio-gap" />
        <Choice
          label="Preview theme"
          value={options.theme}
          onChange={(theme) => set("theme", theme)}
          options={[
            ["light", "Light"],
            ["dark", "Dark"],
          ]}
        />
        <Choice
          label="Preview width"
          value={options.width}
          onChange={(width) => set("width", width)}
          options={[
            ["fit", "Fit"],
            ["390", "390"],
            ["820", "820"],
            ["1280", "1280"],
          ]}
        />
        <Picker
          label="Sample language"
          value={options.locale}
          onChange={(locale) => set("locale", locale as PreviewLocale)}
          groups={[
            {
              options: [
                ["en", "English"],
                ["ru", "Русский"],
                ["fa", "فارسی"],
              ],
            },
          ]}
        />
        <Picker
          label="Text size"
          value={String(options.textScale)}
          onChange={(scale) => set("textScale", Number(scale))}
          groups={[
            {
              options: [
                ["1", "Text 100%"],
                ["1.3", "Text 130%"],
                ["2", "Text 200%"],
              ],
            },
          ]}
        />
      </div>
      <div className="studio-frames" data-split={options.compare === "both"}>
        {options.compare !== "draft" && (
          <Frame title={beforeTitle} state={before} width={options.width} peers={frames.current} />
        )}
        {options.compare !== "before" && (
          <Frame
            title={options.compare === "both" ? "Draft" : `Draft of ${subject.name}`}
            state={draft}
            width={options.width}
            peers={frames.current}
            onMessage={(message) => {
              if (message.type === "usage" && message.systemId === subject.previewId) {
                onUsage(message.usage);
              }
              if (message.type === "fonts") onMissingFonts(message.missing);
            }}
          />
        )}
      </div>
    </section>
  );
}

function Frame({
  title,
  state,
  width,
  peers,
  onMessage,
}: {
  title: string;
  state: PreviewState;
  width: string;
  /** Frames that scroll together, so a comparison stays on the same spot. */
  peers: Set<HTMLIFrameElement>;
  onMessage?: (message: FromPreview) => void;
}) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const [loads, setLoads] = React.useState(0);
  const handler = React.useRef(onMessage);
  handler.current = onMessage;

  React.useEffect(
    () =>
      listen<FromPreview>(
        (sender) => sender !== null && sender === frame.current?.contentWindow,
        "prism-preview",
        (message) => {
          // Every load of the frame starts over, so each "ready" is answered.
          if (message.type === "ready") setLoads((count) => count + 1);
          else handler.current?.(message);
        },
      ),
    [],
  );

  React.useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const message: ToPreview = { source: "prism-studio", type: "state", state };
    // Sent even before the frame says "ready": it may have loaded, and spoken,
    // before this page was interactive. One message per painted frame is enough.
    const id = window.requestAnimationFrame(() =>
      frame.current?.contentWindow?.postMessage(message, window.location.origin),
    );
    return () => window.cancelAnimationFrame(id);
  }, [loads, state]);

  React.useEffect(() => {
    const element = frame.current;
    if (!element?.contentWindow) return;
    peers.add(element);
    const view = element.contentWindow;
    const follow = () => {
      if (view.document.documentElement.dataset.follow === "true") {
        delete view.document.documentElement.dataset.follow;
        return;
      }
      const range = view.document.documentElement.scrollHeight - view.innerHeight;
      for (const peer of peers) {
        const other = peer.contentWindow;
        if (peer === element || !other) continue;
        const otherRange = other.document.documentElement.scrollHeight - other.innerHeight;
        const top = range > 0 ? (view.scrollY / range) * otherRange : 0;
        if (Math.abs(other.scrollY - top) < 2) continue;
        other.document.documentElement.dataset.follow = "true";
        other.scrollTo(0, top);
      }
    };
    view.addEventListener("scroll", follow, { passive: true });
    return () => {
      peers.delete(element);
      view.removeEventListener("scroll", follow);
    };
  }, [loads, peers]);

  const target = width === "fit" ? size.width : Number(width);
  const scale = target > 0 && size.width > 0 ? Math.min(1, size.width / target) : 1;
  return (
    <figure className="studio-frame">
      <figcaption>
        <span>{title}</span>
        <span className="studio-number">
          {Math.round(target)}px{scale < 1 ? `, shown at ${Math.round(scale * 100)}%` : ""}
        </span>
      </figcaption>
      <div className="studio-frame-box" ref={box}>
        <iframe
          ref={frame}
          title={title}
          src="/studio/preview"
          style={{
            width: target || "100%",
            height: size.height ? size.height / scale : "100%",
            transform: scale < 1 ? `scale(${scale})` : undefined,
          }}
        />
      </div>
    </figure>
  );
}
