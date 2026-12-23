"use client";

/** The middle column: one section of decisions, search results, or the review. */
import { Button, NumberField, Slider, Text } from "@prism-system/ui-system-a";
import * as React from "react";
import type { TokenUsage } from "./channel";
import { literalAt, valueAt } from "./model/document";
import { shortName, themeOf, type Finding } from "./model/findings";
import {
  DENSITY,
  PACE,
  ROUNDNESS,
  groupFactor,
  scaleGroup,
  toPixels,
  typeScale,
  type ScaledGroup,
} from "./model/scale";
import {
  SECTIONS,
  missingOptional,
  pathsOfRow,
  rowsOf,
  type Section,
  type SectionId,
  type TokenGroup,
} from "./model/sections";
import { FindingLine, TokenRow } from "./token-row";
import type { DraftChange, Studio } from "./use-studio";

export type EditorView = SectionId | "problems" | "changes";

export type EditorContext = {
  studio: Studio;
  findings: Finding[];
  usage: TokenUsage;
  selected: string | null;
  onSelect: (path: string | null) => void;
  highlighted: boolean;
  onHighlight: (on: boolean) => void;
};

function Rows({
  rows,
  context,
  fullName,
}: {
  rows: string[];
  context: EditorContext;
  fullName?: boolean;
}) {
  const { studio, ...rest } = context;
  return (
    <ul className="studio-rows">
      {rows.map((row) => (
        <TokenRow
          key={row}
          row={row}
          document={studio.document}
          base={studio.subject.base}
          apply={studio.apply}
          fullName={fullName}
          {...rest}
        />
      ))}
    </ul>
  );
}

function Group({
  section,
  group,
  context,
}: {
  section: SectionId;
  group: TokenGroup;
  context: EditorContext;
}) {
  const { document, apply } = context.studio;
  const rows = rowsOf(section, group);
  const present = rows.filter((row) =>
    pathsOfRow(row).some((path) => valueAt(document, path) !== undefined),
  );
  const missing = missingOptional(document, group);
  const id = `studio-group-${group.prefix}`;
  return (
    <section aria-labelledby={id} className="studio-group">
      <div className="studio-group-head">
        <h3 id={id}>{group.title}</h3>
        {section === "color" && present.length > 0 && (
          <span className="studio-columns" aria-hidden="true">
            <span>Light</span>
            <span>Dark</span>
          </span>
        )}
      </div>
      {present.length > 0 && <Rows rows={present} context={context} />}
      {group.optional && present.length === 0 && (
        <div className="studio-optional">
          <Text>{group.optional.hint}</Text>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              apply(group.optional?.add() ?? [], `Add ${group.title.toLowerCase()} colors`)
            }
          >
            Add {group.title.toLowerCase()} colors
          </Button>
        </div>
      )}
      {group.optional && present.length > 0 && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() =>
            apply(
              rows.flatMap(pathsOfRow).map((path) => ({ path, value: undefined })),
              `Remove ${group.title.toLowerCase()} colors`,
            )
          }
        >
          Remove {group.title.toLowerCase()} colors
        </Button>
      )}
      {missing.map((change) => (
        <Button
          key={change.path}
          type="button"
          size="sm"
          variant="outline"
          onClick={() => apply([change], `Add ${change.path}`)}
        >
          Add {change.path.split(".").at(-1)}
        </Button>
      ))}
    </section>
  );
}

function ScaleTool({
  group,
  min,
  max,
  presets,
  studio,
}: {
  group: ScaledGroup;
  min: number;
  max: number;
  presets?: [label: string, factor: number][];
  studio: Studio;
}) {
  const { document, subject, apply } = studio;
  const factor = groupFactor(document, subject.base, group);
  const set = (next: number, gesture?: string) =>
    apply(
      scaleGroup(document, subject.base, group, next),
      `${group.label} ${Math.round(next * 100)}%`,
      gesture,
    );
  const id = `studio-scale-${group.id}`;
  return (
    <div className="studio-tool">
      <div className="studio-channel" dir="ltr">
        <span id={id}>{group.label}</span>
        <Slider
          aria-labelledby={id}
          aria-valuetext={factor === null ? "Edited by hand" : `${Math.round(factor * 100)}%`}
          min={min}
          max={max}
          step={0.05}
          value={factor ?? 1}
          onChange={(event) => set(event.currentTarget.valueAsNumber, `scale:${group.id}`)}
        />
        <output>{factor === null ? "by hand" : `${Math.round(factor * 100)}%`}</output>
      </div>
      {presets && (
        <div className="studio-details-actions">
          {presets.map(([label, value]) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={factor === value}
              onClick={() => set(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      <p className="studio-hint">Scales the starting values. Linked tokens follow their target.</p>
    </div>
  );
}

function TypeTool({ studio }: { studio: Studio }) {
  const current = toPixels(literalAt(studio.document, "typography.size.md")) ?? 16;
  const [ratio, setRatio] = React.useState(1.2);
  const [size, setSize] = React.useState(current);
  React.useEffect(() => setSize(current), [current]);
  const usable = size >= 8 && size <= 32 && ratio > 1 && ratio <= 2;
  return (
    <div className="studio-tool">
      <div className="studio-points">
        <label>
          <span>Body, px</span>
          <NumberField
            min={8}
            max={32}
            step={0.5}
            value={Number.isFinite(size) ? size : ""}
            onChange={(event) => setSize(event.currentTarget.valueAsNumber)}
          />
        </label>
        <label>
          <span>Ratio</span>
          <NumberField
            min={1.05}
            max={2}
            step={0.01}
            value={Number.isFinite(ratio) ? ratio : ""}
            onChange={(event) => setRatio(event.currentTarget.valueAsNumber)}
          />
        </label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!usable}
          onClick={() => studio.apply(typeScale(size, ratio), `Type scale ${size}px × ${ratio}`)}
        >
          Set all sizes
        </Button>
      </div>
    </div>
  );
}

function SectionTools({ section, studio }: { section: SectionId; studio: Studio }) {
  if (section === "typography") return <TypeTool studio={studio} />;
  if (section === "spacing") {
    return (
      <ScaleTool
        studio={studio}
        group={DENSITY}
        min={0.6}
        max={1.5}
        presets={[
          ["Compact", 0.8],
          ["Default", 1],
          ["Roomy", 1.2],
        ]}
      />
    );
  }
  if (section === "shape") return <ScaleTool studio={studio} group={ROUNDNESS} min={0} max={3} />;
  if (section === "motion") return <ScaleTool studio={studio} group={PACE} min={0.5} max={2} />;
  return null;
}

const NOTES: Partial<Record<SectionId, string>> = {
  sizes:
    "Component CSS cannot read a breakpoint from a variable. These reach Tailwind names and React Native.",
};

function SectionView({ section, context }: { section: Section; context: EditorContext }) {
  return (
    <>
      <SectionTools section={section.id} studio={context.studio} />
      {NOTES[section.id] && <p className="studio-hint">{NOTES[section.id]}</p>}
      {section.groups.map((group) => (
        <Group key={group.prefix} section={section.id} group={group} context={context} />
      ))}
    </>
  );
}

function SearchView({ query, context }: { query: string; context: EditorContext }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const { document } = context.studio;
  const rows = SECTIONS.flatMap((section) =>
    section.groups.flatMap((group) => rowsOf(section.id, group)),
  ).filter((row) => {
    const paths = pathsOfRow(row);
    const text = `${row} ${paths.map((path) => literalAt(document, path)).join(" ")}`.toLowerCase();
    return (
      paths.some((path) => valueAt(document, path) !== undefined) &&
      words.every((word) => text.includes(word))
    );
  });
  return (
    <>
      <p className="studio-hint" role="status">
        {rows.length === 0
          ? "No token has this name or value."
          : `${rows.length} ${rows.length === 1 ? "token" : "tokens"}`}
      </p>
      <Rows rows={rows} context={context} fullName />
    </>
  );
}

function ProblemsView({
  findings,
  missingFonts,
  context,
  onOpenToken,
}: {
  findings: Finding[];
  missingFonts: string[];
  context: EditorContext;
  onOpenToken: (path: string) => void;
}) {
  return (
    <>
      {findings.length === 0 && <Text>No problems found.</Text>}
      <ul className="studio-findings">
        {findings.map((finding) => (
          <li key={finding.id}>
            <FindingLine
              finding={finding}
              apply={context.studio.apply}
              onOpen={() => onOpenToken(finding.path)}
            />
          </li>
        ))}
      </ul>
      {missingFonts.length > 0 && (
        <p className="studio-hint">
          The preview has no font file for {missingFonts.join(", ")}, so it shows the next family of
          the list. The product has to load the font itself.
        </p>
      )}
      <p className="studio-hint">
        Contrast is checked for the color pairs every system uses. It does not cover pictures,
        translucent layers, or colors a component mixes on its own.
      </p>
    </>
  );
}

const printed = (value: unknown) =>
  value === undefined
    ? "none"
    : typeof value === "object" && value !== null && "$ref" in value
      ? `= ${shortName(String(value.$ref))}`
      : String(value);

function ChangesView({
  changes,
  context,
  onOpenToken,
}: {
  changes: DraftChange[];
  context: EditorContext;
  onOpenToken: (path: string) => void;
}) {
  const { studio, usage } = context;
  const reached = new Set(
    changes.flatMap(
      ({ path }) => usage[path.replace("themes.dark.", "themes.light.")]?.components ?? [],
    ),
  );
  if (changes.length === 0) {
    return <Text>The draft equals {studio.subject.baseLabel.toLowerCase()}.</Text>;
  }
  return (
    <>
      <p className="studio-hint">
        {changes.length} {changes.length === 1 ? "token" : "tokens"} changed. They reach{" "}
        {reached.size} {reached.size === 1 ? "component" : "components"} of this system.
      </p>
      <ul className="studio-changes">
        {changes.map(({ path, before, after }) => (
          <li key={path}>
            <button type="button" onClick={() => onOpenToken(path)}>
              {shortName(path)}
              {themeOf(path) && <span className="studio-hint"> {themeOf(path)}</span>}
            </button>
            <span className="studio-change-values" dir="ltr">
              {[before, after].map((value, index) => (
                <React.Fragment key={index}>
                  {index === 1 && <span aria-label="becomes">→</span>}
                  {themeOf(path) && typeof value === "string" && (
                    <span className="studio-swatch" aria-hidden="true">
                      <span style={{ backgroundColor: value }} />
                    </span>
                  )}
                  <span>{printed(value)}</span>
                </React.Fragment>
              ))}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Restore ${path}`}
              onClick={() => studio.apply([{ path, value: before as string }], `Restore ${path}`)}
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Editor({
  view,
  query,
  context,
  missingFonts,
  onOpenToken,
}: {
  view: EditorView;
  query: string;
  context: EditorContext;
  missingFonts: string[];
  onOpenToken: (path: string) => void;
}) {
  if (query.trim() !== "") return <SearchView query={query} context={context} />;
  if (view === "problems") {
    return (
      <ProblemsView
        findings={context.findings}
        missingFonts={missingFonts}
        context={context}
        onOpenToken={onOpenToken}
      />
    );
  }
  if (view === "changes") {
    return (
      <ChangesView changes={context.studio.changes} context={context} onOpenToken={onOpenToken} />
    );
  }
  const section = SECTIONS.find((item) => item.id === view);
  return section ? <SectionView section={section} context={context} /> : null;
}
