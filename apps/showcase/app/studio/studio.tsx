"use client";

import { Alert, Badge, Button, SearchField, Select, ToggleGroup } from "@prism-system/ui-system-a";
import { resolveTokenSource } from "@prism-system/contract/tokens";
import * as React from "react";
import { AppNav } from "../app-nav";
import { registeredSystems } from "../registry";
import { componentKits } from "../component-kits";
import { applyTheme, readThemeFromDocument, type AppTheme } from "../theme";
import type { TokenUsage } from "./channel";
import { ConfirmDialog, ExportDialog, ImportDialog, NewSystemDialog } from "./dialogs";
import { Editor, type EditorView } from "./editor";
import { STARTER_ID } from "./model/drafts";
import { themeOf } from "./model/findings";
import { SECTIONS, sectionOf } from "./model/sections";
import type { StudioSources } from "./model/sources";
import { INITIAL_OPTIONS, PreviewPane } from "./preview-pane";
import { useStudio } from "./use-studio";

type OpenDialog = "export" | "import" | "new" | "reset" | "remove" | null;

const NEW_SYSTEM = "new-system";
const NO_USAGE: TokenUsage = {};
const projectComponents = componentKits.flatMap((kit) =>
  Object.keys(kit.components).map((name) => ({ id: `${kit.id}#${name}`, name })),
);

/** Typing has its own undo; anywhere else the shortcut belongs to the draft. */
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement && !["range", "color", "checkbox"].includes(target.type));

export function Studio({ sources }: { sources: StudioSources }) {
  const studio = useStudio(sources);
  const { subject, analysis, changes } = studio;
  const [view, setView] = React.useState<EditorView>("color");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [highlighted, setHighlighted] = React.useState(false);
  const [usage, setUsage] = React.useState<TokenUsage>(NO_USAGE);
  const [missingFonts, setMissingFonts] = React.useState<string[]>([]);
  const [options, setOptions] = React.useState(INITIAL_OPTIONS);
  const [pane, setPane] = React.useState<"edit" | "preview">("edit");
  const [dialog, setDialog] = React.useState<OpenDialog>(null);
  const [said, setSaid] = React.useState("");
  const [theme, setTheme] = React.useState<AppTheme>("light");
  const heading = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => setTheme(readThemeFromDocument()), []);
  React.useEffect(() => {
    setSelected(null);
    setHighlighted(false);
    setMissingFonts([]);
    // Two new systems share the template's components, and so its usage.
  }, [subject.id]);
  React.useEffect(() => setUsage(NO_USAGE), [subject.previewId]);

  const { undo, redo } = studio;
  const announceUndo = React.useCallback(() => {
    const label = undo();
    setSaid(label ? `Undone: ${label}` : "Nothing to undo");
  }, [undo]);
  const announceRedo = React.useCallback(() => {
    const label = redo();
    setSaid(label ? `Redone: ${label}` : "Nothing to redo");
  }, [redo]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (dialog !== null || isTyping(event.target)) return;
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) announceRedo();
        else announceUndo();
      } else if (key === "y") {
        event.preventDefault();
        announceRedo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [announceRedo, announceUndo, dialog]);

  const select = (path: string | null) => {
    setSelected(path);
    if (path === null) setHighlighted(false);
    // Editing a dark color while looking at the light theme would show nothing.
    const wanted = path ? themeOf(path) : null;
    if (wanted && wanted !== options.theme) setOptions({ ...options, theme: wanted });
  };
  const show = (next: EditorView) => {
    setView(next);
    setQuery("");
    setPane("edit");
  };
  const openToken = (path: string) => {
    show(sectionOf(path));
    select(path);
    window.requestAnimationFrame(() => {
      const row = document.querySelector('.studio-row[data-open="true"]');
      row?.scrollIntoView({ block: "center" });
      row?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
    });
  };

  const baseTokens = React.useMemo(() => resolveTokenSource(subject.base), [subject]);
  const { findings } = analysis;
  const errors = findings.filter((finding) => finding.severity === "error").length;
  const fresh = findings.filter(
    (finding) => finding.severity === "warning" && !finding.existing,
  ).length;
  const countIn = (id: EditorView) => {
    if (id === "problems") return findings.length;
    if (id === "changes") return changes.length;
    return changes.filter((change) => sectionOf(change.path) === id).length;
  };
  const components =
    subject.previewId === STARTER_ID
      ? sources.template.components
      : (sources.systems.find((system) => system.id === subject.id)?.components ?? []);

  const title =
    query.trim() !== ""
      ? "Search"
      : view === "problems"
        ? "Problems"
        : view === "changes"
          ? "Changes"
          : (SECTIONS.find((section) => section.id === view)?.title ?? "");
  const railItem = (id: EditorView, label: string) => {
    const count = countIn(id);
    const kind = id === "problems" ? "problems" : "changes";
    return (
      <li key={id}>
        <button
          type="button"
          aria-current={view === id && query === "" ? "true" : undefined}
          onClick={() => {
            show(id);
            heading.current?.focus({ preventScroll: true });
          }}
        >
          <span>{label}</span>
          {count > 0 && (
            <span
              className="studio-count"
              data-tone={id === "problems" ? (errors > 0 ? "error" : "warning") : undefined}
              aria-label={`${count} ${kind}`}
            >
              {count}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <main className="studio maivand-a-ui" data-prism-density="compact" data-pane={pane}>
      <h1 className="studio-hidden">Prism Studio</h1>
      <header className="studio-top">
        {/* A new system lives in this browser, so the other pages cannot open it. */}
        <AppNav current="studio" systemId={subject.isNew ? registeredSystems[0]!.id : subject.id} />
        <Select
          value={subject.id}
          onValueChange={(id) => (id === NEW_SYSTEM ? setDialog("new") : studio.open(id))}
        >
          <Select.Trigger size="sm" aria-label="Design system">
            <Select.Value>{subject.name}</Select.Value>
          </Select.Trigger>
          <Select.Content>
            <Select.Group>
              <Select.Label>Registered systems</Select.Label>
              {studio.subjects
                .filter((item) => !item.isNew)
                .map((item) => (
                  <Select.Item key={item.id} value={item.id}>
                    {item.name}
                  </Select.Item>
                ))}
            </Select.Group>
            {studio.subjects.some((item) => item.isNew) && (
              <Select.Group>
                <Select.Label>Drafts in this browser</Select.Label>
                {studio.subjects
                  .filter((item) => item.isNew)
                  .map((item) => (
                    <Select.Item key={item.id} value={item.id}>
                      {item.name}
                    </Select.Item>
                  ))}
              </Select.Group>
            )}
            <Select.Separator />
            <Select.Item value={NEW_SYSTEM}>New system…</Select.Item>
          </Select.Content>
        </Select>
        {subject.isNew && <Badge variant="info">Draft only</Badge>}
        <span className="studio-gap" />
        <div className="studio-actions" role="group" aria-label="Draft">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!studio.canUndo}
            onClick={announceUndo}
          >
            Undo
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!studio.canRedo}
            onClick={announceRedo}
          >
            Redo
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={changes.length === 0}
            onClick={() => setDialog("reset")}
          >
            Reset
          </Button>
          {subject.isNew && (
            <Button type="button" size="sm" variant="ghost" onClick={() => setDialog("remove")}>
              Delete draft
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => setDialog("import")}>
            Import
          </Button>
          <Button type="button" size="sm" onClick={() => setDialog("export")}>
            Export
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={
              theme === "dark" ? "Use the light Studio theme" : "Use the dark Studio theme"
            }
            onClick={() => {
              const next = theme === "dark" ? "light" : "dark";
              setTheme(next);
              applyTheme(next);
            }}
          >
            {theme === "dark" ? "Light UI" : "Dark UI"}
          </Button>
        </div>
      </header>

      <div className="studio-pane-switch">
        <ToggleGroup
          type="single"
          aria-label="Pane"
          value={pane}
          onValueChange={(next) => next && setPane(next as "edit" | "preview")}
        >
          <ToggleGroup.Item value="edit">Edit</ToggleGroup.Item>
          <ToggleGroup.Item value="preview">Preview</ToggleGroup.Item>
        </ToggleGroup>
      </div>

      <div className="studio-body">
        <nav className="studio-rail" aria-label="Tokens">
          <SearchField
            label="Find a token"
            hideLabel
            placeholder="Find a token"
            value={query}
            onValueChange={setQuery}
          />
          <ul>{SECTIONS.map((section) => railItem(section.id, section.title))}</ul>
          <ul aria-label="Review">
            {railItem("problems", "Problems")}
            {railItem("changes", "Changes")}
          </ul>
        </nav>

        <section className="studio-editor" aria-labelledby="studio-editor-title">
          <h2 id="studio-editor-title" ref={heading} tabIndex={-1}>
            {title}
          </h2>
          {studio.notice && (
            <Alert variant={studio.notice === "outdated" ? "warning" : "info"}>
              <Alert.Title>
                {studio.notice === "outdated"
                  ? "The package changed since this draft was started"
                  : "Your draft from this browser is open"}
              </Alert.Title>
              <Alert.Description>
                {studio.notice === "outdated"
                  ? "Look through Changes before you export."
                  : `It has ${changes.length} ${changes.length === 1 ? "change" : "changes"}.`}
              </Alert.Description>
              <Button type="button" size="sm" variant="outline" onClick={studio.dismissNotice}>
                Got it
              </Button>
            </Alert>
          )}
          {!studio.kept && (
            <Alert variant="warning">
              <Alert.Title>This browser cannot keep the draft</Alert.Title>
              <Alert.Description>Export it before you close the page.</Alert.Description>
            </Alert>
          )}
          <Editor
            view={view}
            query={query}
            missingFonts={missingFonts}
            onOpenToken={openToken}
            context={{
              studio,
              findings,
              usage,
              selected,
              onSelect: select,
              highlighted,
              onHighlight: setHighlighted,
            }}
          />
        </section>

        <PreviewPane
          subject={subject}
          subjects={studio.subjects}
          tokens={studio.tokens}
          baseTokens={baseTokens}
          components={components}
          projectComponents={projectComponents}
          options={options}
          onOptions={setOptions}
          highlight={highlighted && selected ? [selected] : []}
          onUsage={setUsage}
          onMissingFonts={setMissingFonts}
        />
      </div>

      <footer className="studio-status">
        <span>
          {analysis.valid
            ? "Valid token source"
            : "Not valid yet, preview shows the last valid draft"}
        </span>
        <NativeStatus
          shipped={subject.nativeComponents}
          blocked={findings.some((finding) => finding.topic === "React Native")}
        />
        <span role="status" aria-live="polite">
          {said}
        </span>
      </footer>

      <ExportDialog
        open={dialog === "export"}
        onOpenChange={(open) => setDialog(open ? "export" : null)}
        subject={subject}
        document={studio.document}
        valid={analysis.valid}
        errors={errors}
        warnings={fresh}
        onReview={() => {
          setDialog(null);
          show("problems");
        }}
      />
      <ImportDialog
        open={dialog === "import"}
        onOpenChange={(open) => setDialog(open ? "import" : null)}
        onImport={(imported, problems) => {
          studio.replace(imported, "Import tokens");
          setSaid("Tokens imported");
          show(problems > 0 ? "problems" : "changes");
        }}
      />
      <NewSystemDialog
        open={dialog === "new"}
        onOpenChange={(open) => setDialog(open ? "new" : null)}
        sources={sources}
        takenIds={[...sources.reservedIds, ...studio.subjects.map((item) => item.id)]}
        onCreate={(id, name, startedFrom, base) => {
          studio.create(id, name, startedFrom, base);
          show("color");
        }}
      />
      <ConfirmDialog
        open={dialog === "reset"}
        onOpenChange={(open) => setDialog(open ? "reset" : null)}
        title="Reset the draft?"
        text={`All ${changes.length} changes return to ${subject.baseLabel.toLowerCase()}. You can undo this.`}
        action="Reset"
        onConfirm={() => studio.replace(subject.base, "Reset")}
      />
      <ConfirmDialog
        open={dialog === "remove"}
        onOpenChange={(open) => setDialog(open ? "remove" : null)}
        title={`Delete ${subject.name}?`}
        text="This draft exists only in this browser. You cannot undo this."
        action="Delete"
        onConfirm={studio.remove}
      />
    </main>
  );
}

/** What Studio can honestly say about React Native: values, never a render. */
function NativeStatus({ shipped, blocked }: { shipped: string[] | null; blocked: boolean }) {
  const values = blocked
    ? "Some values have no React Native form"
    : "Every value converts to React Native";
  return (
    <span>
      {values}
      {shipped === null
        ? ". This system has no native package."
        : shipped.length === 0
          ? ". Its native package has no components yet."
          : `. Its native package has ${shipped.length} components.`}{" "}
      This preview is web only.
    </span>
  );
}
