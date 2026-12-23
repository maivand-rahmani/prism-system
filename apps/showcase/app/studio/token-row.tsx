"use client";

import { Badge, Button, Select } from "@prism-system/ui-system-a";
import { ChevronDownIcon } from "@prism-system/ui-system-a/icons";
import * as React from "react";
import type { TokenUse } from "./channel";
import { ColorEditor, ColorPick, EasingEditor, LiteralInput, ShadowEditor } from "./editors";
import {
  TOKEN_SPECS,
  followersOf,
  isLink,
  linkTargets,
  literalAt,
  valueAt,
  type TokenDocument,
  type TokenLiteral,
} from "./model/document";
import { shortName, themeOf, type Finding } from "./model/findings";
import { toPixels } from "./model/scale";
import { isOptional, pathsOfRow } from "./model/sections";
import type { Apply } from "./use-studio";

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

const labelOf = (row: string) =>
  row
    .split(".")
    .slice(1)
    .join(" ")
    .replace(/^(?:family|size|weight|lineHeight|letterSpacing|scale|semantic|duration|easing) /, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase();

export type RowProps = {
  row: string;
  document: TokenDocument;
  base: TokenDocument;
  findings: Finding[];
  usage: Record<string, TokenUse>;
  selected: string | null;
  onSelect: (path: string | null) => void;
  highlighted: boolean;
  onHighlight: (on: boolean) => void;
  apply: Apply;
  /** Search results show the full name, because the group heading is gone. */
  fullName?: boolean;
};

/** One design decision: its name, its value per theme, and the editor beneath it. */
export function TokenRow(props: RowProps) {
  const { row, document, base, findings, selected, onSelect, apply, fullName } = props;
  const paths = pathsOfRow(row);
  const open = selected !== null && paths.includes(selected) ? selected : null;
  const isColor = paths.length === 2;
  const single = paths[0] as string;
  const issue = findings.find((finding) => paths.includes(finding.path) && !isColor);
  const messageId = `${row}-message`;
  const literal = literalAt(document, single);
  const value = valueAt(document, single);
  const changed = paths.some((path) => !same(valueAt(document, path), valueAt(base, path)));
  const name = fullName ? row : labelOf(row);
  return (
    <li className="studio-row" data-open={open !== null} data-token={row}>
      <div className="studio-row-line">
        <span className="studio-row-name">
          {name}
          {changed && <span className="studio-dot" role="img" aria-label="changed" />}
        </span>
        {isColor ? (
          paths.map((path) => (
            <ColorCell
              key={path}
              path={path}
              document={document}
              failing={findings.some((finding) => finding.path === path)}
              open={open === path}
              onSelect={onSelect}
            />
          ))
        ) : (
          <>
            {isLink(value) ? (
              <span className="studio-linked" dir="ltr">
                = {value.$ref}
              </span>
            ) : (
              <LiteralInput
                path={single}
                value={(value ?? "") as TokenLiteral}
                label={row}
                invalid={issue?.severity === "error"}
                describedBy={issue ? messageId : undefined}
                onChange={(next, gesture) =>
                  apply([{ path: single, value: next }], `Change ${row}`, gesture)
                }
              />
            )}
            <Specimen path={single} literal={literal} document={document} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="studio-more"
              aria-expanded={open !== null}
              aria-label={`Details of ${row}`}
              onClick={() => onSelect(open ? null : single)}
            >
              <ChevronDownIcon aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
      {issue && (
        <p className="studio-row-message" data-severity={issue.severity} id={messageId}>
          {issue.message}
        </p>
      )}
      {open && <TokenDetails {...props} path={open} />}
    </li>
  );
}

function ColorCell({
  path,
  document,
  failing,
  open,
  onSelect,
}: {
  path: string;
  document: TokenDocument;
  failing: boolean;
  open: boolean;
  onSelect: (path: string | null) => void;
}) {
  const value = valueAt(document, path);
  const literal = String(literalAt(document, path) ?? "unresolved");
  return (
    <button
      type="button"
      className="studio-cell"
      aria-expanded={open}
      aria-label={`${shortName(path)}, ${themeOf(path)}: ${literal}${failing ? ", has a warning" : ""}`}
      onClick={() => onSelect(open ? null : path)}
    >
      <span className="studio-swatch">
        <span style={{ backgroundColor: literal }} />
      </span>
      <span className="studio-cell-value" dir="ltr">
        {isLink(value) ? `= ${shortName(value.$ref)}` : literal}
      </span>
      {failing && <span className="studio-flag" aria-hidden="true" />}
    </button>
  );
}

/** A small picture of the value where a number alone says little. */
function Specimen({
  path,
  literal,
  document,
}: {
  path: string;
  literal: TokenLiteral | undefined;
  document: TokenDocument;
}) {
  const kind = TOKEN_SPECS.get(path)?.kind;
  const pixels = toPixels(literal);
  const css = String(literal ?? "");
  const family = String(literalAt(document, "typography.family.sans") ?? "inherit");
  if (path.startsWith("typography.size.") && pixels !== null) {
    return (
      <span className="studio-specimen">
        <span className="studio-number">{pixels}px</span>
        <span style={{ fontFamily: family, fontSize: Math.min(pixels, 28) }}>Ag</span>
      </span>
    );
  }
  if (path.startsWith("spacing.") && pixels !== null) {
    return (
      <span className="studio-specimen">
        <span className="studio-number">{pixels}px</span>
        <i className="studio-bar" style={{ inlineSize: Math.min(pixels, 64) }} />
      </span>
    );
  }
  if (path.startsWith("radius.")) {
    return (
      <span className="studio-specimen">
        <i className="studio-corner" style={{ borderStartStartRadius: css }} />
      </span>
    );
  }
  if (kind === "family" || kind === "weight" || kind === "letterSpacing") {
    const style =
      kind === "family"
        ? { fontFamily: css }
        : kind === "weight"
          ? { fontFamily: family, fontWeight: css }
          : { fontFamily: family, letterSpacing: css };
    return (
      <span className="studio-specimen">
        <span style={style}>Sample 24</span>
      </span>
    );
  }
  if (kind === "shadow") {
    return (
      <span className="studio-specimen">
        <i className="studio-lift" style={{ boxShadow: css }} />
      </span>
    );
  }
  return (
    <span className="studio-specimen">
      {pixels !== null && !css.endsWith("px") && <span className="studio-number">{pixels}px</span>}
    </span>
  );
}

const OWN = "own-value";

function TokenDetails({
  path,
  document,
  base,
  findings,
  usage,
  highlighted,
  onHighlight,
  apply,
}: RowProps & { path: string }) {
  const kind = TOKEN_SPECS.get(path)?.kind;
  const value = valueAt(document, path);
  const literal = literalAt(document, path);
  const published = valueAt(base, path);
  const targets = React.useMemo(() => linkTargets(document, path), [document, path]);
  const followers = followersOf(document, path);
  const use = usage[path.replace("themes.dark.", "themes.light.")];
  const theme = themeOf(path);
  const own = findings.filter((finding) => finding.path === path && theme !== null);
  const link = isLink(value) ? value.$ref : null;
  const change = (next: TokenLiteral, gesture?: string) =>
    apply([{ path, value: next }], `Change ${path}`, gesture);
  const pinned = theme ? use?.pinned.includes(theme) : (use?.pinned.length ?? 0) > 0;
  return (
    <div className="studio-details">
      {theme && (
        <p className="studio-details-title">{theme === "light" ? "Light theme" : "Dark theme"}</p>
      )}
      {!link && literal !== undefined && (
        <>
          {kind === "color" && (
            <>
              <div className="studio-value">
                <LiteralInput
                  path={path}
                  value={literal}
                  label={`${path} value`}
                  invalid={own.some((finding) => finding.severity === "error")}
                  onChange={change}
                />
                <ColorPick path={path} value={literal} onChange={change} />
              </div>
              <ColorEditor path={path} value={literal} document={document} onChange={change} />
            </>
          )}
          {kind === "shadow" && <ShadowEditor path={path} value={literal} onChange={change} />}
          {kind === "easing" && (
            <EasingEditor
              path={path}
              value={literal}
              duration={String(literalAt(document, "motion.duration.slow") ?? "300ms")}
              onChange={change}
            />
          )}
        </>
      )}
      {own.map((finding) => (
        <FindingLine key={finding.id} finding={finding} apply={apply} />
      ))}
      {targets.length > 0 && (
        <div className="studio-follow">
          <span id={`${path}-follow`}>Value comes from</span>
          <Select
            value={link ?? OWN}
            onValueChange={(next) => {
              if (next === OWN) {
                if (literal !== undefined) {
                  apply([{ path, value: literal }], `Unlink ${path}`);
                }
              } else apply([{ path, value: { $ref: next } }], `Link ${path}`);
            }}
          >
            <Select.Trigger size="sm" aria-labelledby={`${path}-follow`}>
              <Select.Value>{link ?? "This token"}</Select.Value>
            </Select.Trigger>
            <Select.Content>
              <Select.Item value={OWN}>This token</Select.Item>
              {targets.map((target) => (
                <Select.Item key={target} value={target}>
                  {target}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>
      )}
      {(use || followers.length > 0) && (
        <dl className="studio-reach">
          {followers.length > 0 && (
            <div>
              <dt>Followed by</dt>
              <dd>{followers.join(", ")}</dd>
            </div>
          )}
          {use && (
            <div>
              <dt>Changes</dt>
              <dd>
                {use.components.length > 0 ? (
                  <details>
                    <summary>
                      {use.components.length}{" "}
                      {use.components.length === 1 ? "component" : "components"}
                    </summary>
                    {use.components.join(", ")}
                  </details>
                ) : (
                  "No component reads it directly. Products still get it as a variable and a Tailwind name."
                )}
              </dd>
            </div>
          )}
          {pinned && (
            <div>
              <dt>Limited</dt>
              <dd>
                This package&apos;s own CSS sets another value
                {theme
                  ? ` in the ${theme} theme`
                  : use?.pinned.length === 1
                    ? ` in the ${use.pinned[0]} theme`
                    : ""}
                , so the change does not show there.
              </dd>
            </div>
          )}
        </dl>
      )}
      <div className="studio-details-actions">
        {(use?.selectors.length ?? 0) > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={highlighted}
            onClick={() => onHighlight(!highlighted)}
          >
            {highlighted ? "Hide where used" : "Show where used"}
          </Button>
        )}
        {!same(value, published) && published !== undefined && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => apply([{ path, value: published as TokenLiteral }], `Restore ${path}`)}
          >
            Restore {isLink(published) ? "link" : String(published)}
          </Button>
        )}
        {isOptional(path) && theme === null && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => apply([{ path, value: undefined }], `Remove ${path}`)}
          >
            Remove token
          </Button>
        )}
      </div>
    </div>
  );
}

export function FindingLine({
  finding,
  apply,
  onOpen,
}: {
  finding: Finding;
  apply: Apply;
  onOpen?: () => void;
}) {
  const tone = { error: "danger", warning: "warning", note: "outline" } as const;
  const { fix } = finding;
  return (
    <div className="studio-finding" data-severity={finding.severity}>
      <div className="studio-finding-meta">
        <Badge size="sm" variant={tone[finding.severity]}>
          {finding.topic}
        </Badge>
        {finding.existing && <span className="studio-hint">Also in the starting version</span>}
      </div>
      <p>{finding.message}</p>
      <div className="studio-details-actions">
        {fix && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => apply(fix.changes, fix.label)}
          >
            {fix.label}
          </Button>
        )}
        {onOpen && (
          <Button type="button" size="sm" variant="ghost" onClick={onOpen}>
            Open token
          </Button>
        )}
      </div>
    </div>
  );
}
