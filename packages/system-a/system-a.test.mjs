#!/usr/bin/env node
/**
 * System A regression suite.
 *
 * Static checks prove that token values, semantic roles, density modes, the
 * declared catalog, icons, entrypoints, and stylesheet order agree. The SSR
 * checks render optional capabilities through the published `dist` root export
 * (run `pnpm build` first) and assert their native semantics, accessible
 * relationships, and compound parts. Browser behavior and visual identity stay
 * manual review.
 *
 * Run with: node --test system-a.test.mjs
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const packageDir = dirname(fileURLToPath(import.meta.url));
const read = (...parts) => readFileSync(join(packageDir, ...parts), "utf8");
const readJson = (...parts) => JSON.parse(read(...parts));

const tokensSource = readJson("tokens.source.json");
const descriptor = readJson("design-system.source.json");
const manifest = readJson("design-system.json");
const pkg = readJson("package.json");
const tokensCss = read("src", "styles", "tokens.css");
const semanticsCss = read("src", "styles", "semantics.css");
const baseCss = read("src", "styles", "base.css");
const stylesIndex = read("src", "styles", "index.css");
const barrel = read("src", "components", "index.ts");
const runtimeSource = read("src", "design-system.ts");

const kebab = (value) => value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

function tokenLeaves(tree, prefix = []) {
  return Object.entries(tree).flatMap(([key, value]) => {
    if (key === "$schema" || key === "schemaVersion") return [];
    if (value !== null && typeof value === "object") return tokenLeaves(value, [...prefix, key]);
    return [{ path: [...prefix, key], value }];
  });
}

function cssVariableName(path) {
  const [group] = path;
  const leaf = path.slice(1).map(kebab).join("-");
  if (group === "typography") {
    return path[1] === "family"
      ? `--maivand-a-typography-family-${kebab(path[2])}`
      : `--maivand-a-typography-${leaf}`;
  }
  return `--maivand-a-${group}-${leaf}`;
}

const colorLeaves = (theme) =>
  tokenLeaves(tokensSource.themes[theme].color).map((leaf) => ({
    name: `--maivand-a-color-${leaf.path.map(kebab).join("-")}`,
    value: leaf.value,
  }));

const componentCssFiles = [...stylesIndex.matchAll(/@import\s+"([^"]+\.css)"/g)]
  .map((match) => match[1])
  .filter(
    (specifier) => specifier.startsWith("../components/") || specifier.startsWith("../icons/"),
  )
  .map((specifier) => join(packageDir, "src", "styles", specifier));

test("tokens propagate to the generated artifacts and both themes stay complete", () => {
  const typescript = read("src", "tokens", "index.ts");
  const leaves = tokenLeaves({
    typography: tokensSource.typography,
    spacing: tokensSource.spacing,
    containers: tokensSource.containers,
    breakpoints: tokensSource.breakpoints,
    radius: tokensSource.radius,
    shadow: tokensSource.shadow,
    motion: tokensSource.motion,
  });
  // Long values are wrapped after the colon to stay Prettier-stable.
  const flatTokensCss = tokensCss.replace(/\s*\n\s*/g, " ");
  for (const leaf of leaves) {
    const name = cssVariableName(leaf.path);
    assert.ok(flatTokensCss.includes(`${name}: ${leaf.value};`), `tokens.css is missing ${name}`);
    assert.ok(
      typescript.includes(JSON.stringify(leaf.value)) || typescript.includes(String(leaf.value)),
      `src/tokens/index.ts is missing ${leaf.path.join(".")}`,
    );
  }

  const light = colorLeaves("light");
  const dark = colorLeaves("dark");
  assert.deepEqual(
    light.map((leaf) => leaf.name),
    dark.map((leaf) => leaf.name),
  );
  const darkStart = tokensCss.indexOf(':root[data-prism-theme="dark"]');
  assert.ok(darkStart > 0, "tokens.css must publish a dark theme block");
  for (const leaf of light) {
    assert.ok(tokensCss.slice(0, darkStart).includes(`${leaf.name}: ${leaf.value};`));
  }
  for (const leaf of dark) {
    assert.ok(tokensCss.slice(darkStart).includes(`${leaf.name}: ${leaf.value};`));
  }
});

test("the semantic layer derives from canonical tokens and every role resolves", () => {
  const derived = [...semanticsCss.matchAll(/(--maivand-a-color-[a-z0-9-]+)\s*:\s*([^;]+);/g)];
  assert.ok(derived.length > 0);
  for (const [, name, value] of derived) {
    assert.ok(
      value.includes("var(--maivand-a-color-") ||
        value.includes("color-mix(") ||
        value === "transparent",
      `${name} must derive from a canonical token`,
    );
  }
  assert.match(
    semanticsCss,
    /--maivand-a-color-state-selected:\s*var\(--maivand-a-color-action-secondary\)/,
  );
  for (const mode of ["compact", "spacious"]) {
    const block = semanticsCss.slice(semanticsCss.indexOf(`[data-prism-density="${mode}"]`));
    for (const metric of [
      "--maivand-a-control-height-md",
      "--maivand-a-table-cell-padding-block",
      "--maivand-a-surface-padding",
    ]) {
      assert.ok(block.includes(metric), `${mode} density must override ${metric}`);
    }
  }

  const defined = new Set(
    [...`${tokensCss}\n${semanticsCss}`.matchAll(/(--maivand-a-[a-z0-9-]+)\s*:/g)].map(
      (match) => match[1],
    ),
  );
  const sources = [
    baseCss,
    semanticsCss,
    tokensCss,
    read("src", "styles", "tailwind.css"),
    ...componentCssFiles.map((file) => readFileSync(file, "utf8")),
  ];
  const missing = new Set();
  for (const source of sources) {
    for (const match of source.matchAll(/var\((--maivand-a-[a-z0-9-]+)/g)) {
      if (!defined.has(match[1])) missing.add(match[1]);
    }
  }
  assert.deepEqual([...missing], []);
});

test("component styles stay tokenized and motion is reduced-motion aware", () => {
  const offenses = [];
  const animated = [];
  for (const file of componentCssFiles) {
    const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of source.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/g)) {
      offenses.push(`${file}: raw color ${match[0]}`);
    }
    for (const match of source.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px\b/g)) {
      if (Number(match[1]) > 2) offenses.push(`${file}: arbitrary ${match[0]}`);
    }
    if (source.includes("@keyframes") && !source.includes("prefers-reduced-motion")) {
      animated.push(file);
    }
  }
  assert.deepEqual(offenses, [], offenses.join("\n"));
  assert.deepEqual(animated, []);
  assert.match(
    baseCss,
    /@media \(prefers-reduced-motion: reduce\) \{\s*:where\(\.maivand-a-ui\),/,
    "the base reset must cover the component root, not only descendants",
  );
});

test("focus rings and pressed feedback stay on the shared token layer", () => {
  const sources = [
    ["base.css", baseCss],
    ...componentCssFiles.map((file) => [file, readFileSync(file, "utf8")]),
  ];
  const shadowFocus = [];
  for (const [name, source] of sources) {
    for (const match of source.matchAll(/:focus-visible[^{]*\{([^}]*)\}/g)) {
      if (match[1].includes("--maivand-a-shadow-focus")) shadowFocus.push(name);
    }
  }
  assert.deepEqual(shadowFocus, [], "focus rings must use the solid ring, not the shadow token");

  const buttonCss = read("src", "components", "button", "button.css");
  assert.match(
    buttonCss,
    /:active:not\(:disabled\)\s*\{\s*background-image:\s*linear-gradient\(\s*var\(--maivand-a-color-state-active\),/,
    "buttons need token-based press feedback",
  );
  assert.doesNotMatch(
    buttonCss,
    /^\s*background:\s/m,
    "button fills must use background-color so the pressed image layer survives hover",
  );

  for (const file of ["input", "textarea", "combobox", "select", "search-field"]) {
    assert.match(
      read("src", "components", file, `${file}.css`),
      /outline-color:\s*var\(--maivand-a-color-status-danger\)/,
      `${file} must use the danger focus ring when invalid`,
    );
  }
  assert.match(
    baseCss,
    /\[aria-invalid="true"\]:focus-visible\s*\{\s*outline-color:\s*var\(--maivand-a-color-status-danger\)/,
    "native invalid fields must use the danger focus ring",
  );
});

test("overlay layers, interaction states, and surface roles stay complete", () => {
  assert.ok(
    tokensSource.layers.dropdown > tokensSource.layers.modal,
    "popper overlays must paint above a modal panel",
  );
  assert.ok(tokensSource.layers.dropdown < tokensSource.layers.toast);

  const darkStart = semanticsCss.indexOf(':root[data-prism-theme="dark"]');
  const darkBlock = semanticsCss.slice(darkStart, semanticsCss.indexOf("[data-prism-density"));
  assert.match(darkBlock, /--maivand-a-color-overlay-backdrop:\s*color-mix\([\s\S]*surface-sunken/);
  assert.match(darkBlock, /--maivand-a-color-accent-hover:/);
  assert.match(darkBlock, /--maivand-a-color-action-primary-hover:/);

  assert.match(read("src", "components", "badge", "badge.css"), /\.maivand-a-badge-secondary/);

  const buttonCss = read("src", "components", "button", "button.css");
  assert.match(buttonCss, /font-weight:\s*var\(--maivand-a-typography-weight-medium\)/);
  assert.match(
    buttonCss,
    /\.maivand-a-button-icon\s*\{[^}]*min-height:\s*var\(--maivand-a-control-height-md\)/,
  );
  assert.match(
    buttonCss,
    /:disabled:where\(:not\(\[aria-busy="true"\]\)\)/,
    "the generic disabled rule must not outrank variant overrides",
  );

  assert.match(read("src", "components", "checkbox", "checkbox.css"), /data-invalid/);
  assert.match(
    read("src", "components", "checkbox", "checkbox.css"),
    /status-danger-soft/,
    "invalid checked checkbox uses the soft validation surface",
  );
  assert.match(read("src", "components", "radio-group", "radio-group.css"), /outline-color:/);
  assert.match(
    read("src", "components", "switch", "switch.css"),
    /:not\(:focus-visible\)\s*\{[^}]*border-width\)/,
    "invalid switch has one resting 1px edge, not a second focus ring",
  );

  const selectSource = read("src", "components", "select", "Select.tsx");
  assert.match(selectSource, /ChevronDownIcon/);
  assert.match(selectSource, /resolvedInvalid/);
  assert.match(selectSource, /hasError = invalid \|\| Boolean\(error\)/);
  const selectCss = read("src", "components", "select", "select.css");
  assert.match(selectCss, /maivand-a-select-chevron/);
  assert.match(selectCss, /\[data-radix-select-viewport\]\s*\{[^}]*max-height/);
  assert.match(selectCss, /\[data-placeholder\]\s+\.maivand-a-select-value/);

  const cardCss = read("src", "components", "card", "card.css");
  assert.match(cardCss, /:has\(\s*> \.maivand-a-card-header/);
  assert.match(cardCss, /:not\(\.maivand-a-card-padding-sm\):not\(\.maivand-a-card-padding-lg\)/);
  const tableCss = read("src", "components", "table", "table.css");
  assert.match(tableCss, /\[data-state="selected"\]/);
  assert.match(tableCss, /\[data-align="end"\]/);

  const menuCss = read("src", "components", "dropdown-menu", "dropdown-menu.css");
  assert.doesNotMatch(
    menuCss,
    /\[data-highlighted\]\s*\{\s*background:\s*var\(--maivand-a-color-state-selected\)/,
    "hover highlight must not read as a checked item",
  );
});

test("descriptor, barrel, runtime map, stylesheet, icons, and entrypoints agree", () => {
  const declared = Object.keys(descriptor.components);
  assert.equal(Object.keys(manifest.components).length, declared.length);
  const barrelModules = [...barrel.matchAll(/export \* from "\.\/([a-z0-9-]+)\/index"/g)].map(
    (match) => match[1],
  );
  const runtimeBlock = runtimeSource.slice(
    runtimeSource.indexOf("components: {"),
    runtimeSource.indexOf("meta:"),
  );
  const runtimeNames = [...runtimeBlock.matchAll(/^\s{4}([A-Z][A-Za-z0-9]*),$/gm)].map(
    (match) => match[1],
  );
  assert.deepEqual(runtimeNames.slice().sort(), declared.slice().sort());
  for (const name of declared) {
    assert.ok(barrelModules.includes(kebab(name)), `barrel is missing ${name}`);
    assert.ok(existsSync(join(packageDir, "src", "components", kebab(name), `${name}.tsx`)));
    assert.ok(existsSync(join(packageDir, "src", "components", kebab(name), `${kebab(name)}.css`)));
  }
  const stylesheetOrder = [
    ...stylesIndex.matchAll(/@import\s+"\.\.\/components\/([a-z0-9-]+)\//g),
  ].map((match) => match[1]);
  assert.deepEqual(stylesheetOrder, declared.map(kebab));

  const names = descriptor.icons.names;
  assert.equal(names.length, 50);
  const iconExports = [
    ...read("src", "icons", "index.ts").matchAll(/export \{ ([A-Za-z]+Icon) \}/g),
  ].map((match) => match[1]);
  assert.deepEqual(
    iconExports,
    names.map((name) => `${name}Icon`),
  );
  for (const name of names) {
    assert.ok(existsSync(join(packageDir, "src", "icons", `${name}.tsx`)));
    assert.ok(manifest.publicApi["./icons"].includes(`${name}Icon`));
  }
  assert.deepEqual(pkg.exports["./icons"], {
    types: "./dist/icons/index.d.ts",
    webpack: "./dist/icons/client.mjs",
    import: "./dist/icons/index.mjs",
    require: "./dist/icons/index.js",
  });
  assert.ok(stylesIndex.includes('@import "../icons/icons.css";'));
  assert.match(read("tsup.config.ts"), /"icons\/index": "src\/icons\/index\.ts"/);
  assert.equal(descriptor.contractVersion, 4);
  assert.equal(manifest.contractVersion, 4);
  assert.equal(manifest.version, pkg.version);

  const brief = readJson("design-brief.json");
  assert.deepEqual(brief.components, declared, "the shipped brief must list the catalog");
  assert.match(brief.foundations.surfaceModel, /opaque/, "overlays are opaque in this system");
});

test("nested accordion keyboard navigation stays scoped to its own level", () => {
  const source = read("src", "components", "accordion", "Accordion.tsx");
  assert.match(source, /data-maivand-accordion=""/);
  assert.match(
    source,
    /\.filter\(\(trigger\)\s*=>\s*trigger\.closest\(\s*["']\[data-maivand-accordion\]["']\s*\)\s*===\s*root\s*\)/,
  );
  assert.match(source, /const triggers = Array\.from\(/);
  assert.match(source, /triggers\[nextIndex\]\?\.focus\(\)/);
});

/* ---------------------------------------------------------------------------
 * Server-rendered optional capabilities (require `pnpm build` first).
 * ------------------------------------------------------------------------- */

const packageRequire = createRequire(join(packageDir, "package.json"));
const system = packageRequire("./dist/index.js");
const h = React.createElement;
const render = (element) => renderToStaticMarkup(element);

test("new optional components keep their native semantics and accessible names", () => {
  const { Avatar, Skeleton, Spinner, EmptyState, Section, Breadcrumbs, SearchField } = system;

  const avatar = render(
    h(Avatar, { "aria-label": "Maya Chen" }, [
      h(Avatar.Image, { key: "image", src: "/maya.png", alt: "Maya Chen" }),
      h(Avatar.Fallback, { key: "fallback" }, "MC"),
    ]),
  );
  assert.match(avatar, /maivand-a-avatar/);
  assert.match(avatar, /<img[^>]*alt="Maya Chen"/);
  assert.match(avatar, />MC</);
  assert.match(render(h(Skeleton)), /aria-hidden="true"/);

  for (const size of ["sm", "md", "lg"]) {
    const spinner = render(h(Spinner, { label: "Loading records", size }));
    assert.match(spinner, /role="status"/);
    assert.match(spinner, /aria-label="Loading records"/);
  }

  const empty = render(
    h(EmptyState, null, [
      h(EmptyState.Title, { key: "title" }, "No saved views"),
      h(EmptyState.Description, { key: "description" }, "Saved views appear here."),
    ]),
  );
  assert.match(empty, /<h3[^>]*>No saved views<\/h3>/);

  const section = render(
    h(Section, null, [
      h(Section.Header, { key: "header" }, h(Section.Title, null, "Invoices")),
      h(Section.Content, { key: "content" }, "12 open invoices."),
    ]),
  );
  assert.match(section, /<section[^>]*maivand-a-section/);
  assert.match(section, /<h2[^>]*>Invoices<\/h2>/);

  const breadcrumbs = render(
    h(Breadcrumbs, null, [
      h(Breadcrumbs.List, { key: "list" }, [
        h(Breadcrumbs.Item, { key: "home" }, h(Breadcrumbs.Link, { href: "/" }, "Home")),
        h(
          Breadcrumbs.Item,
          { key: "current" },
          h(Breadcrumbs.Current, { "aria-current": "page" }, "Invoices"),
        ),
      ]),
    ]),
  );
  assert.match(breadcrumbs, /<nav[^>]*aria-label="Breadcrumb"/);
  assert.match(breadcrumbs, /aria-current="page"/);

  const search = render(
    h(SearchField, {
      label: "Find an invoice",
      defaultValue: "INV-1042",
      hint: "Search by number or customer.",
      clearLabel: "Clear search",
    }),
  );
  assert.match(search, /<label[^>]*for="[^"]+"[^>]*>Find an invoice<\/label>/);
  assert.match(search, /type="search"/);
  assert.match(search, /aria-label="Clear search"/);
  assert.match(search, /aria-describedby="[^"]*hint/);
});

test("groups, overlays, data, and existing optional capabilities render safely", () => {
  const {
    Alert,
    AlertDialog,
    CheckboxGroup,
    DescriptionList,
    Fieldset,
    Meter,
    Metric,
    Pagination,
    Popover,
    Progress,
    Select,
    Table,
    Timeline,
    Toast,
    ToggleGroup,
    Toolbar,
  } = system;

  const group = render(
    h(
      CheckboxGroup,
      {
        legend: "Weekly intentions",
        name: "intentions",
        defaultValue: ["read"],
        hint: "Choose what matters this week.",
      },
      [
        h(CheckboxGroup.Item, { key: "read", value: "read", label: "Read daily" }),
        h(CheckboxGroup.Item, { key: "walk", value: "walk", label: "Take a walk" }),
      ],
    ),
  );
  assert.match(group, /<fieldset[^>]*maivand-a-checkbox-group/);
  assert.match(group, /<legend[^>]*>Weekly intentions<\/legend>/);
  assert.match(group, /type="checkbox"[^>]*checked=""/);

  const toggles = render(
    h(ToggleGroup, { type: "single", defaultValue: "day", "aria-label": "View" }, [
      h(ToggleGroup.Item, { key: "day", value: "day" }, "Day"),
      h(ToggleGroup.Item, { key: "week", value: "week" }, "Week"),
    ]),
  );
  assert.match(toggles, /role="radiogroup"/);
  assert.match(toggles, /data-state="on"/);

  const toolbar = render(
    h(Toolbar, { "aria-label": "Formatting" }, [
      h(Toolbar.Button, { key: "bold" }, "Bold"),
      h(Toolbar.Separator, { key: "separator" }),
    ]),
  );
  assert.match(toolbar, /role="toolbar"/);

  const select = render(
    h(Select, { label: "Density", size: "lg", error: "Choose a density" }, [
      h(
        Select.Trigger,
        { key: "trigger", "aria-describedby": "external-help" },
        h(Select.Value, { key: "value" }, "Compact"),
      ),
      h(Select.Content, { key: "content" }, h(Select.Item, { value: "compact" }, "Compact")),
    ]),
  );
  assert.match(select, /aria-invalid="true"/);
  assert.match(select, /maivand-a-input-lg/);
  assert.match(select, /aria-describedby="external-help [^"]*-message"/);
  assert.match(select, /maivand-a-select-chevron/);
  assert.match(select, /Choose a density/);

  const toast = render(
    h(Toast.Provider, { duration: null }, [
      h(Toast.Viewport, { key: "viewport" }, [
        h(Toast.Root, { key: "root", defaultOpen: true, duration: null }, [
          h(Toast.Title, { key: "title" }, "Draft saved"),
          h(Toast.Close, { key: "close", "aria-label": "Dismiss" }),
        ]),
      ]),
    ]),
  );
  assert.match(toast, /<ol[^>]*aria-label="Notifications"/);
  assert.match(toast, /<li[^>]*role="status"/);

  const popover = render(
    h(Popover, null, [
      h(Popover.Trigger, { key: "trigger" }, "Open note"),
      h(Popover.Content, { key: "content" }, "Hidden until opened"),
    ]),
  );
  assert.match(popover, /<button[^>]*aria-haspopup="dialog"[^>]*>Open note<\/button>/);
  const dialog = render(
    h(AlertDialog, null, [
      h(AlertDialog.Trigger, { key: "trigger" }, "Delete invoice"),
      h(AlertDialog.Content, { key: "content" }, h(AlertDialog.Title, null, "Delete?")),
    ]),
  );
  assert.match(dialog, /<button[^>]*>Delete invoice<\/button>/);
  assert.doesNotMatch(dialog, /Delete\?/, "closed portal content must not render");

  const table = render(
    h(Table, { "aria-label": "Invoices" }, [
      h(
        Table.Header,
        { key: "header" },
        h(Table.Row, null, h(Table.Head, { scope: "col" }, "Total")),
      ),
      h(Table.Body, { key: "body" }, h(Table.Row, null, h(Table.Cell, null, "1,204.00"))),
    ]),
  );
  assert.match(table, /<th[^>]*scope="col"/);
  assert.match(table, /<td[^>]*maivand-a-table-cell/);

  const metric = render(
    h(Metric, null, [
      h(Metric.Label, { key: "label" }, "Revenue"),
      h(Metric.Value, { key: "value" }, "128,400.00"),
    ]),
  );
  assert.match(metric, /<dl[^>]*maivand-a-metric/);
  assert.match(metric, /<dt[^>]*>Revenue<\/dt>/);
  assert.match(metric, /<dd[^>]*>128,400.00<\/dd>/);

  assert.match(
    render(
      h(Alert, { variant: "warning", role: "status" }, [
        h(Alert.Title, { key: "title" }, "Unsaved changes"),
        h(Alert.Description, { key: "description" }, "Save before leaving."),
      ]),
    ),
    /role="status"/,
  );
  assert.match(render(h(Progress, { value: 64, "aria-label": "Import" })), /aria-label="Import"/);
  assert.match(render(h(Fieldset, null, h(Fieldset.Legend, null, "Billing"))), /<fieldset/);
  assert.match(render(h(Pagination, { "aria-label": "Pages" })), /<nav|<ol/);
  assert.match(
    render(h(DescriptionList, null, h(DescriptionList.Item, null, "Owner"))),
    /<dl|<dt|<dd/,
  );
  assert.match(render(h(Timeline, { "aria-label": "Activity" })), /aria-label="Activity"/);
  assert.match(
    render(h(Meter, { value: 72, min: 0, max: 100, low: 60, high: 85, "aria-label": "Storage" })),
    /<meter/,
  );
});

test("mobile adaptation keeps touch, hover, and floating-surface contracts explicit", () => {
  // The coarse layer must follow both density blocks and match every density
  // root/wrapper, so compact can tune rhythm but never shrink a touch target.
  const coarseStart = semanticsCss.indexOf("@media (pointer: coarse)");
  assert.ok(coarseStart > 0, "the coarse-pointer layer must exist");
  assert.ok(
    coarseStart > semanticsCss.lastIndexOf('[data-prism-density="spacious"]', coarseStart),
    "the coarse layer must be declared after the density blocks",
  );
  const coarseBlock = semanticsCss.slice(coarseStart);
  for (const declaration of [
    "--maivand-a-control-height-sm: 2.75rem;",
    "--maivand-a-control-height-md: 2.875rem;",
    "--maivand-a-control-height-lg: 3rem;",
    "--maivand-a-menu-item-height: 2.75rem;",
    "--maivand-a-selection-hit-size: 2.75rem;",
    "--maivand-a-tag-height: 2.75rem;",
    "--maivand-a-list-row-height: 2.75rem;",
    "--maivand-a-tree-row-height: 2.75rem;",
    "--maivand-a-typography-input-size: 1rem;",
  ]) {
    assert.ok(coarseBlock.includes(declaration), `coarse layer must declare ${declaration}`);
  }
  assert.match(coarseBlock, /:root\[data-prism-density\],/);
  assert.match(coarseBlock, /:root\[data-prism-density="compact"\]/);
  assert.match(coarseBlock, /:root\[data-prism-density="spacious"\]/);
  const compactCoarse = coarseBlock.match(
    /:root\[data-prism-density="compact"\],[\s\S]*?(?=:root\[data-prism-density="spacious"\])/,
  )?.[0];
  assert.ok(compactCoarse, "compact coarse block must exist");
  assert.doesNotMatch(
    compactCoarse,
    /--maivand-a-(?:control-height|menu-item-height|selection-hit-size|tag-height|list-row-height|tree-row-height)/,
    "compact may tune rhythm but never re-declare a touch height",
  );

  // Theme roots tell native controls and scrollbars which scheme to render.
  assert.match(semanticsCss, /^:root \{[^}]*color-scheme: light;/m);
  assert.match(
    semanticsCss,
    /:root\[data-prism-theme="dark"\] \{[^}]*color-scheme: dark;/,
    "the dark theme must declare color-scheme: dark",
  );
  for (const token of [
    "--maivand-a-touch-target",
    "--maivand-a-switch-hit-size",
    "--maivand-a-switch-travel-sm",
    "--maivand-a-switch-travel-md",
    "--maivand-a-switch-travel-lg",
    "--maivand-a-container-gutter",
    "--maivand-a-overlay-gutter",
    "--maivand-a-overlay-max-height",
    "--maivand-a-floating-max-height",
    "--maivand-a-floating-max-width",
    "--maivand-a-sheet-max-height",
    "--maivand-a-safe-area-block-start",
    "--maivand-a-safe-area-block-end",
    "--maivand-a-safe-area-inline-start",
    "--maivand-a-safe-area-inline-end",
  ]) {
    assert.ok(semanticsCss.includes(`${token}:`), `semantics.css must define ${token}`);
  }

  // The platform layer owns the browser artifacts no component should re-invent.
  for (const declaration of [
    "-webkit-tap-highlight-color: transparent;",
    "-webkit-text-size-adjust: 100%;",
    "text-size-adjust: 100%;",
    "touch-action: manipulation;",
    "user-select: none;",
    "overscroll-behavior: contain;",
  ]) {
    assert.ok(baseCss.includes(declaration), `base.css must declare ${declaration}`);
  }
  assert.match(
    baseCss,
    /@media \(pointer: coarse\) \{\s*:where\(\.maivand-a-ui\) :where\([\s\S]*?font-size: var\(--maivand-a-typography-input-size\) !important;/,
    "text-entry controls need a hard 16px coarse floor",
  );

  // No component may leave a hover state to become sticky after a tap.
  const hoverQuery = "@media (hover: hover) and (pointer: fine)";
  function mediaRanges(source, query) {
    const ranges = [];
    let search = 0;
    for (;;) {
      const start = source.indexOf(query, search);
      if (start < 0) return ranges;
      const brace = source.indexOf("{", start);
      let depth = 1;
      let index = brace + 1;
      while (index < source.length && depth > 0) {
        if (source[index] === "{") depth += 1;
        else if (source[index] === "}") depth -= 1;
        index += 1;
      }
      ranges.push([start, index]);
      search = index;
    }
  }
  const hoverOffenses = [];
  const hoverSources = [
    ["src/styles/base.css", baseCss],
    ...componentCssFiles.map((file) => [file, readFileSync(file, "utf8")]),
  ];
  for (const [name, source] of hoverSources) {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
    const ranges = mediaRanges(code, hoverQuery);
    for (const match of code.matchAll(/:hover\b/g)) {
      if (!ranges.some(([start, end]) => start <= match.index && match.index < end)) {
        const line = code.slice(0, match.index).split("\n").length;
        hoverOffenses.push(`${name}:${line}`);
      }
    }
  }
  assert.deepEqual(hoverOffenses, [], hoverOffenses.join("\n"));

  // Signature mobile treatments: bounded floating surfaces, safe areas, real
  // scroll rails, and a table wrapper without a new public API.
  const dialogCss = read("src", "components", "dialog", "dialog.css");
  assert.match(dialogCss, /@media \(max-width: 30rem\)/);
  assert.match(dialogCss, /max-height: var\(--maivand-a-sheet-max-height\)/);
  assert.match(dialogCss, /--maivand-a-safe-area-block-end/);
  assert.match(dialogCss, /position: sticky/);
  assert.match(dialogCss, /translateY\(1\.5rem\)/);
  assert.match(read("src", "components", "alert-dialog", "alert-dialog.css"), /100dvh/);
  const toastCss = read("src", "components", "toast", "toast.css");
  assert.match(toastCss, /--maivand-a-safe-area-block-end/);
  assert.match(toastCss, /--maivand-a-touch-target/);
  assert.match(
    read("src", "components", "popover", "popover.css"),
    /--maivand-a-overlay-max-height/,
  );
  assert.match(
    read("src", "components", "tooltip", "tooltip.css"),
    /max-width: min\(var\(--maivand-a-overlay-max-width-sm\), var\(--maivand-a-floating-max-width\)\)/,
  );
  assert.match(
    read("src", "components", "select", "select.css"),
    /:where\(\.maivand-a-ui\)\.maivand-a-select-content \[data-radix-select-viewport\]/,
    "the viewport cap must match the content element that carries the UI scope",
  );
  const dateRangeCss = read("src", "components", "date-range-picker", "date-range-picker.css");
  assert.match(dateRangeCss, /repeat\(auto-fit, minmax\(min\(8rem, 100%\), 1fr\)\)/);
  assert.match(dateRangeCss, /--maivand-a-typography-caption-size/);
  assert.match(read("src", "components", "tabs", "tabs.css"), /overflow-x: auto/);
  assert.match(
    read("src", "components", "tabs", "tabs.css"),
    /overscroll-behavior-inline: contain/,
  );
  const tableCss = read("src", "components", "table", "table.css");
  assert.match(tableCss, /\.maivand-a-table-scroll \{/);
  assert.match(tableCss, /overflow-x: auto/);
  assert.match(read("src", "components", "switch", "switch.css"), /--maivand-a-switch-hit-size/);
  assert.match(read("src", "components", "switch", "switch.css"), /--maivand-a-switch-travel-lg/);
  assert.match(
    read("src", "components", "container", "container.css"),
    /--maivand-a-container-gutter/,
  );
  assert.match(read("src", "components", "card", "card.css"), /flex-wrap: wrap/);
  assert.match(read("src", "components", "badge", "badge.css"), /max-width: 100%/);
  assert.match(read("src", "components", "skeleton", "skeleton.css"), /animation: none/);
  assert.match(
    read("src", "components", "file-dropzone", "file-dropzone.css"),
    /outline-color: var\(--maivand-a-color-status-danger\)/,
  );

  // Touch keyboard hints are additive defaults: consumers can still override.
  const searchField = read("src", "components", "search-field", "SearchField.tsx");
  for (const attribute of [
    'enterKeyHint="search"',
    'autoCapitalize="none"',
    'autoCorrect="off"',
    "spellCheck={false}",
  ]) {
    assert.ok(searchField.includes(attribute), `SearchField must default ${attribute}`);
  }
  assert.match(read("src", "components", "number-field", "NumberField.tsx"), /inputMode="decimal"/);
});
