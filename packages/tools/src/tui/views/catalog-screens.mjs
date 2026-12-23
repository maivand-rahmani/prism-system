import { Text } from "ink";
import { Button, List, MouseLayout } from "runeframe";
import { CATEGORY_NAMES } from "../utils/constants.mjs";
import { InlineTaskActions } from "../components/InlineTaskActions.mjs";
import { compatibilityProblems } from "../../project-catalog.mjs";
import {
  componentEntries,
  iconEntries,
  isComponentAvailable,
  tokenEntries,
} from "../utils/catalog-view.mjs";
import {
  componentMetadata,
  detailSummary,
  displayValue,
  effectMetadataText,
  extensionRequirementsText,
  isRecord,
  resultRows,
} from "../utils/format.mjs";
import { Heading, catalogDetail, h, line, paragraph, rule, statusBadge } from "../primitives.mjs";

const PLATFORM_LABELS = { web: "Web", native: "React Native" };

/** What a project component is, how to import it, and what keeps it from working. */
function projectComponentDetails(component) {
  const problems = compatibilityProblems(component);
  const platforms = Object.keys(component.platforms).map(
    (platform) => PLATFORM_LABELS[platform] ?? platform,
  );
  return paragraph(
    [
      rule("SELECTED COMPONENT", "project-detail-rule"),
      h(Heading, { key: "project-name", compact: true }, component.name),
      catalogDetail("PURPOSE", component.summary, "purpose"),
      component.importPath !== null &&
        catalogDetail(
          "IMPORT",
          `import { ${component.name} } from "${displayValue(component.importPath)}"`,
          "import",
        ),
      catalogDetail("PLATFORMS", platforms.join(", "), "platforms"),
      catalogDetail(
        "WORKS WITH INSTALLED",
        problems.length === 0 ? "yes" : problems.join(". "),
        "compatibility",
      ),
      catalogDetail(
        "DECLARED IN",
        component.source === null ? "prism.components.json" : component.source,
        "source",
      ),
    ],
    { key: "project-details", marginTop: 1 },
  );
}

/** Shown before a project has any component of its own. */
function projectComponentsIntro(canCreate) {
  return paragraph(
    [
      h(
        Text,
        { key: "none", wrap: "wrap" },
        "This project adds no components of its own yet. Add one when the design system has no component for what the product needs.",
      ),
      h(
        Text,
        { key: "how", dimColor: true, wrap: "wrap" },
        canCreate
          ? "Press n: name it, say what it is for, and review the files before anything is written."
          : "Create one with prism-ds components create <Name>.",
      ),
    ],
    { key: "project-intro", marginTop: 1 },
  );
}

export function renderComponents(props) {
  const {
    componentError,
    componentCatalog,
    componentQuery = "",
    selectedExtensionName,
    selectedComponentName,
    rows,
    setSelectedExtensionName,
    setSelectedComponentName,
    screenActions,
    focusedFooterAction,
    setFocusedFooterAction,
    operation,
  } = props;
  const actions = (keys, key) =>
    h(InlineTaskActions, {
      key,
      actions: screenActions,
      keys,
      focusedKey: focusedFooterAction,
      onFocusChange: setFocusedFooterAction,
      busy: operation?.status === "loading",
    });
  if (componentError) {
    return paragraph([
      line(
        [
          statusBadge("error", "Component catalog unavailable", "status"),
          h(Text, { key: "error", wrap: "wrap" }, componentError),
        ],
        { key: "component-error" },
      ),
      actions(["reload-components", "refresh-project"], "component-error-actions"),
    ]);
  }
  if (!componentCatalog)
    return h(Text, { dimColor: true }, "Reading the installed public manifest catalog…");

  const filtering = componentQuery !== "";
  // A filter searches the whole catalog, whichever section was open before it.
  const componentSection = filtering ? "filter" : props.componentSection;
  const available = (component) => isComponentAvailable(componentCatalog, component);
  const categories = isRecord(componentCatalog.capabilities?.categories)
    ? componentCatalog.capabilities.categories
    : {};
  const categoryEntries = Object.entries(categories).filter(([name]) => CATEGORY_NAMES.has(name));
  const extensions = Array.isArray(componentCatalog.extensions) ? componentCatalog.extensions : [];
  const entriesLabel = filtering
    ? "matching"
    : componentSection === "optional"
      ? "optional"
      : componentSection === "project"
        ? "project"
        : "required";
  const entries = componentEntries(componentCatalog, {
    section: componentSection,
    query: componentQuery,
  });
  const sectionAvailableCount = entries.filter(available).length;
  const sectionUnavailableCount = entries.length - sectionAvailableCount;
  const selectedExtension =
    extensions.find((extension) => extension.name === selectedExtensionName) ??
    extensions[0] ??
    null;
  const visibleEntries = componentSection === "extensions" ? extensions : entries;
  const selectedComponent =
    componentSection === "extensions" || componentSection === "categories"
      ? null
      : (visibleEntries.find((component) => component.name === selectedComponentName) ??
        visibleEntries[0] ??
        null);
  const projectProblems = Array.isArray(componentCatalog.project?.problems)
    ? componentCatalog.project.problems
    : [];
  const selectedComponentIndex = selectedComponent
    ? visibleEntries.findIndex((component) => component.name === selectedComponent.name)
    : -1;
  const componentItems = visibleEntries.map((component, index) => {
    return {
      id: `component-${component.name}-${index}`,
      label:
        componentSection === "extensions"
          ? `EXTENSION  ${component.name}`
          : `${available(component) ? "AVAILABLE" : "UNAVAILABLE"}  ${component.name}${
              filtering && component.kind === "project" ? " · added by this project" : ""
            }`,
      description: "",
      component,
    };
  });

  return paragraph([
    h(
      Heading,
      { key: "title" },
      componentSection === "extensions"
        ? "Declared system extensions"
        : componentSection === "project"
          ? "Components this project adds"
          : "Manifest component catalog",
    ),
    actions(
      [
        "search-components",
        "clear-filter",
        "required",
        "optional",
        "categories",
        "extensions",
        "project-components",
        "new-component",
        "reload-components",
        "refresh-project",
      ],
      "component-actions",
    ),
    h(
      Text,
      { key: "counts", dimColor: true },
      componentSection === "extensions"
        ? `${extensions.length} declared extension${extensions.length === 1 ? "" : "s"}`
        : componentSection === "categories"
          ? `${categoryEntries.length} capability categories`
          : componentSection === "project"
            ? `${entries.length} component${entries.length === 1 ? "" : "s"} added by this project`
            : `${sectionAvailableCount} available · ${sectionUnavailableCount} unavailable · ${entries.length} ${entriesLabel} components${filtering ? ` · filter: ${componentQuery}` : ""}`,
    ),
    componentSection !== "extensions" &&
      componentSection !== "categories" &&
      entries.length > 0 &&
      h(Text, { key: "component-navigation-hint", dimColor: true }, "j/k select · ↑/↓ scroll"),
    componentSection !== "extensions" &&
      componentSection !== "categories" &&
      (entries.length > 12 || filtering) &&
      selectedComponent &&
      selectedComponent.kind !== "project" &&
      paragraph(
        [
          line(
            [
              statusBadge(
                available(selectedComponent) ? "success" : "muted",
                available(selectedComponent) ? "Available" : "Unavailable",
                "component-status",
              ),
              h(Heading, { key: "component-name", compact: true }, selectedComponent.name),
            ],
            { key: "component-heading", flexWrap: "wrap" },
          ),
          h(
            Text,
            { key: "component-details", dimColor: true, wrap: "wrap" },
            componentMetadata(selectedComponent) ||
              (selectedComponent.required ? "Required contract component." : "Optional component."),
          ),
        ],
        { key: "component-details", marginTop: 1 },
      ),
    componentSection === "project" &&
      projectProblems.map((problem, index) =>
        h(
          Text,
          { key: `project-problem-${index}`, color: "yellow", wrap: "wrap" },
          `Fix first: ${problem}`,
        ),
      ),
    componentSection === "categories"
      ? categoryEntries.length === 0
        ? h(
            Text,
            { key: "no-categories", dimColor: true },
            "No capability categories are declared in the returned manifest catalog.",
          )
        : h(
            MouseLayout,
            { key: "category-list", flexDirection: "column", marginTop: 1 },
            categoryEntries.map(([name, category]) => {
              const shipped = Array.isArray(category?.available) ? category.available : [];
              const missing = Array.isArray(category?.unavailable) ? category.unavailable : [];
              return paragraph(
                [
                  h(Text, { key: "name", bold: true, color: "cyan" }, name),
                  h(
                    Text,
                    { key: "available", wrap: "wrap" },
                    `Available: ${shipped.join(", ") || "none"}`,
                  ),
                  h(
                    Text,
                    { key: "unavailable", dimColor: true, wrap: "wrap" },
                    `Unavailable: ${missing.join(", ") || "none"}`,
                  ),
                ],
                { key: `category-${name}`, marginBottom: 1 },
              );
            }),
          )
      : componentItems.length > 0
        ? h(List, {
            key: `component-list-${componentSection}`,
            items: componentItems,
            selectedId:
              componentSection === "extensions"
                ? selectedExtension
                  ? `component-${selectedExtension.name}-${extensions.indexOf(selectedExtension)}`
                  : undefined
                : selectedComponent
                  ? `component-${selectedComponent.name}-${selectedComponentIndex}`
                  : undefined,
            onSelect: (id) => {
              const index = componentItems.findIndex((item) => item.id === id);
              if (componentSection === "extensions") {
                setSelectedExtensionName(extensions[index]?.name ?? null);
              } else {
                setSelectedComponentName(visibleEntries[index]?.name ?? null);
              }
            },
            renderItem: (item, { focused, selected }) =>
              h(
                Text,
                {
                  bold: focused || selected,
                  color: focused ? "cyan" : undefined,
                  wrap: "truncate-end",
                },
                `${selected ? "› " : "  "}${item.label}`,
              ),
            // A single line per item keeps large catalogs compact. Let the
            // AppShell viewport scroll the complete catalog instead of
            // hiding later entries inside a nested list window.
            maxVisible:
              componentItems.length > 12
                ? componentItems.length
                : Math.max(2, Math.min(12, componentItems.length, rows - 11)),
          })
        : componentSection === "project"
          ? projectComponentsIntro(screenActions.some(({ key }) => key === "new-component"))
          : h(
              Text,
              { key: "empty", dimColor: true },
              componentSection === "extensions"
                ? "This system does not publish any custom extensions."
                : filtering
                  ? "No components match this filter. Every word must occur; Esc clears it."
                  : `No ${entriesLabel} catalog entries were returned.`,
            ),
    selectedComponent?.kind === "project" && projectComponentDetails(selectedComponent),
    componentSection === "extensions" &&
      selectedExtension &&
      paragraph(
        [
          rule("SELECTED EXTENSION", "extension-detail-rule"),
          h(Heading, { key: "extension-name", compact: true }, selectedExtension.name),
          catalogDetail("DESCRIPTION", selectedExtension.description, "description"),
          catalogDetail(
            "IMPORT",
            `import { ${selectedExtension.name} } from "${displayValue(selectedExtension.importPath)}"`,
            "import",
          ),
          catalogDetail(
            "API / ENTRYPOINT",
            `v${displayValue(selectedExtension.apiVersion)} · ${displayValue(selectedExtension.entrypoint)}`,
            "api-entrypoint",
          ),
          catalogDetail("EFFECTS", effectMetadataText(selectedExtension.effects), "effects"),
          catalogDetail(
            "REQUIREMENTS",
            extensionRequirementsText(selectedExtension),
            "requirements",
          ),
          catalogDetail(
            "DOCS / EXAMPLE",
            `${displayValue(selectedExtension.docs)} · ${displayValue(selectedExtension.example)}`,
            "docs-example",
          ),
        ],
        { key: "extension-details", marginTop: 1 },
      ),
    h(
      Text,
      { key: "manifest-note", dimColor: true },
      componentSection === "extensions"
        ? "Only declared extensions are shown. Details reflect this installed public manifest."
        : componentSection === "categories"
          ? "Category membership and availability reflect the installed manifest; categories are not exhaustive."
          : componentSection === "project"
            ? "Read from prism.components.json. The Checks tab verifies the document and the sources."
            : `${componentItems.length} ${entriesLabel} entries · j/k select · ↑/↓ scroll · availability reflects this installed public manifest.`,
    ),
  ]);
}

export function renderTokens(props) {
  const {
    tokenError,
    tokenCatalog,
    tokenGroup,
    tokenQuery,
    compact,
    rows,
    selectTokenGroup,
    screenActions,
    focusedFooterAction,
    setFocusedFooterAction,
    operation,
  } = props;
  const actions = (keys, key) =>
    h(InlineTaskActions, {
      key,
      actions: screenActions,
      keys,
      focusedKey: focusedFooterAction,
      onFocusChange: setFocusedFooterAction,
      busy: operation?.status === "loading",
    });
  if (tokenError) {
    return paragraph([
      line(
        [
          statusBadge("error", "Token catalog unavailable", "status"),
          h(Text, { key: "error", wrap: "wrap" }, tokenError),
        ],
        { key: "token-error" },
      ),
      actions(["reload-tokens", "refresh-project"], "token-error-actions"),
    ]);
  }
  if (!tokenCatalog)
    return h(Text, { dimColor: true }, "Reading the installed public manifest token catalog…");

  const groups = Array.isArray(tokenCatalog.groups) ? tokenCatalog.groups : [];
  const groupNames = Array.isArray(tokenCatalog.groupNames) ? tokenCatalog.groupNames : [];
  const selected = groups.find((group) => group.group === tokenGroup) ?? groups[0];
  const selectedGroupName = selected?.group ?? groupNames[0] ?? null;
  const query = tokenQuery.trim();
  const listed = tokenEntries(tokenCatalog, { group: selectedGroupName, query });
  const tokenItems = listed.tokens.map((token, index) => {
    const tailwind = isRecord(token.tailwind)
      ? [token.tailwind.variable, token.tailwind.utility, token.tailwind.variant]
          .filter((value) => typeof value === "string" && value !== "")
          .join(" · ") || "No named Tailwind mapping"
      : "No named Tailwind mapping";
    const access =
      typeof token.native === "string"
        ? `React Native: ${token.native}`
        : `CSS: ${displayValue(token.cssVariable)} · Tailwind: ${tailwind}`;
    return {
      id: `token-${token.group}-${token.path}-${index}`,
      label: query ? `${token.group}  ${token.name ?? token.path}` : (token.name ?? token.path),
      description: `Path: ${displayValue(token.path)} · ${access}`,
    };
  });

  return paragraph([
    h(Heading, { key: "title" }, "Semantic token names"),
    actions(
      [
        "previous-group",
        "next-group",
        "search-tokens",
        "clear-filter",
        "reload-tokens",
        "refresh-project",
      ],
      "token-actions",
    ),
    h(
      Text,
      { key: "caveat", wrap: "wrap" },
      "The public manifest exposes semantic names and mappings only. Literal CSS values are not published in the manifest.",
    ),
    groupNames.length > 0 &&
      h(
        MouseLayout,
        { key: "groups", flexDirection: "row", flexWrap: "wrap" },
        groupNames.map((name) =>
          h(
            MouseLayout,
            { key: `group-${name}`, marginRight: 1 },
            h(
              Button,
              {
                variant: !query && name === selectedGroupName ? "primary" : "ghost",
                onActivate: () => selectTokenGroup(name),
              },
              h(
                Text,
                { bold: !query && name === selectedGroupName },
                `${!query && name === selectedGroupName ? "› " : ""}${name}`,
              ),
            ),
          ),
        ),
      ),
    h(
      Text,
      { key: "count", dimColor: true },
      `${listed.label} · ${listed.tokens.length}/${listed.total} token names${query ? ` · filter: ${query}` : ""}`,
    ),
    tokenItems.length > 0
      ? h(List, {
          key: `token-list-${query ? "filter" : (selectedGroupName ?? "none")}`,
          items: tokenItems,
          maxVisible: Math.max(2, Math.min(10, rows - (compact ? 12 : 14))),
        })
      : h(
          Text,
          { key: "empty", dimColor: true },
          query
            ? "No token names match this filter. Every word must occur; Esc clears it."
            : "This returned group contains no token names.",
        ),
  ]);
}

export function renderIcons(props) {
  const {
    iconError,
    iconCatalog,
    iconQuery,
    selectedIconName,
    compact,
    rows,
    setSelectedIconName,
    screenActions,
    focusedFooterAction,
    setFocusedFooterAction,
    operation,
  } = props;
  const actions = (keys, key) =>
    h(InlineTaskActions, {
      key,
      actions: screenActions,
      keys,
      focusedKey: focusedFooterAction,
      onFocusChange: setFocusedFooterAction,
      busy: operation?.status === "loading",
    });
  if (iconError) {
    return paragraph([
      line(
        [
          statusBadge("error", "Icon catalog unavailable", "status"),
          h(Text, { key: "error", wrap: "wrap" }, iconError),
        ],
        { key: "icon-error" },
      ),
      actions(["reload-icons", "refresh-project"], "icon-error-actions"),
    ]);
  }
  if (!iconCatalog)
    return h(Text, { dimColor: true }, "Reading the installed public manifest icon catalog…");

  const icons = Array.isArray(iconCatalog.icons) ? iconCatalog.icons : [];
  const availableIcons = icons.filter((icon) => icon?.available === true);
  const unavailableCount = icons.length - availableIcons.length;
  const query = iconQuery.trim();
  const visibleIcons = iconEntries(iconCatalog, { query });
  const selectedIcon =
    visibleIcons.find((icon) => icon.name === selectedIconName) ?? visibleIcons[0] ?? null;
  const iconItems = visibleIcons.map((icon) => ({
    id: `icon-${icon.name}`,
    label: `${icon.name}  ${icon.exportName}`,
    description: `Category: ${displayValue(icon.category)} · ${displayValue(icon.importPath)}`,
  }));

  return paragraph([
    h(Heading, { key: "title" }, "Icon catalog"),
    actions(["search-icons", "clear-filter", "reload-icons", "refresh-project"], "icon-actions"),
    h(
      Text,
      { key: "counts", dimColor: true },
      `${availableIcons.length} available · ${unavailableCount} unavailable`,
    ),
    !iconCatalog.supported &&
      line(
        [
          statusBadge("info", "No icon catalog", "status"),
          h(
            Text,
            { key: "unsupported", wrap: "wrap" },
            "No icon catalog is declared by this design system.",
          ),
        ],
        { key: "icon-unsupported" },
      ),
    iconCatalog.supported &&
      h(
        Text,
        { key: "caveat", wrap: "wrap" },
        "Only icons published by the installed public ./icons entrypoint are listed and importable.",
      ),
    iconCatalog.supported &&
      h(
        Text,
        { key: "count", dimColor: true },
        `${visibleIcons.length}/${availableIcons.length} icon names${query ? ` · filter: ${query}` : ""}`,
      ),
    iconCatalog.supported &&
      (iconItems.length > 0
        ? h(List, {
            key: "icon-list",
            items: iconItems,
            selectedId: selectedIcon ? `icon-${selectedIcon.name}` : undefined,
            onSelect: (id) => {
              const icon = iconItems.find((item) => item.id === id);
              if (!icon) return;
              setSelectedIconName(icon.id.slice("icon-".length));
            },
            maxVisible: Math.max(2, Math.min(10, rows - (compact ? 12 : 14))),
          })
        : h(
            Text,
            { key: "empty", dimColor: true },
            query
              ? "No icon names match this filter. Every word must occur; Esc clears it."
              : "This system publishes no available icon names.",
          )),
    iconCatalog.supported &&
      selectedIcon &&
      paragraph(
        [
          rule("SELECTED ICON", "icon-detail-rule"),
          h(Heading, { key: "icon-name", compact: true }, selectedIcon.exportName),
          catalogDetail(
            "IMPORT",
            selectedIcon.importStatement ?? "Not importable; this icon is not published.",
            "icon-import",
          ),
          catalogDetail(
            "ENTRYPOINT",
            `${displayValue(selectedIcon.entrypoint)} · ${displayValue(selectedIcon.importPath)}`,
            "icon-entrypoint",
          ),
          catalogDetail("CATEGORY", selectedIcon.category, "icon-category"),
          catalogDetail(
            "REQUIREMENTS",
            extensionRequirementsText(selectedIcon),
            "icon-requirements",
          ),
        ],
        { key: "icon-details", marginTop: 1 },
      ),
    h(
      Text,
      { key: "manifest-note", dimColor: true },
      iconCatalog.supported
        ? "Availability reflects this installed public manifest; unavailable canonical names are not importable."
        : "The shared icon vocabulary is not a catalog; this system does not publish icon exports.",
    ),
  ]);
}

const CHECK_SCOPES = [
  [
    "scope-check",
    "Offline health report for config, manifest, exports, usage, and components. CSS imports are checked only for an explicit path; this screen never searches for or guesses a CSS file.",
  ],
  [
    "scope-doctor",
    "Read-only diagnostics for the target, discovery, installed package, public manifest, and configuration.",
  ],
  ["scope-usage", "Strict AST validation of consumer TS/TSX usage, not application tests."],
  [
    "scope-tailwind",
    "Read-only Tailwind bridge plan for one CSS path you enter; nothing is written.",
  ],
];

export function renderChecks(props) {
  const {
    checkKind,
    checkResult,
    checkError,
    compact,
    rows,
    screenActions,
    focusedFooterAction,
    setFocusedFooterAction,
    operation,
    actionsInHeader,
  } = props;
  const kind = checkKind;
  const headline = checkResult?.summary ?? `${kind} report`;
  const summary = checkResult
    ? detailSummary(checkResult, kind).filter((text) => text !== headline)
    : [];
  const rowsForResult = checkResult ? resultRows(checkResult, kind) : [];
  return paragraph([
    h(Heading, { key: "title" }, "Read-only project checks"),
    // What each check covers matters before a run; afterwards the report does.
    ...(checkResult ? [] : CHECK_SCOPES).map(([key, text]) => h(Text, { key, wrap: "wrap" }, text)),
    !actionsInHeader &&
      h(InlineTaskActions, {
        key: "check-actions",
        actions: screenActions,
        keys: [
          "find-repair",
          "run-check",
          "run-doctor",
          "run-usage",
          "check-css",
          "refresh-project",
        ],
        focusedKey: focusedFooterAction,
        onFocusChange: setFocusedFooterAction,
        busy: operation?.status === "loading",
      }),
    checkError &&
      !checkResult &&
      line(
        [
          statusBadge("error", "Report contains failures", "status"),
          h(Text, { key: "error", wrap: "wrap" }, checkError),
        ],
        { key: "check-error" },
      ),
    checkResult &&
      line(
        [
          statusBadge(
            checkResult.ok ? "success" : "error",
            checkResult.ok ? "Passed" : "Failed",
            "status",
          ),
          h(Text, { key: "summary", wrap: "wrap" }, headline),
        ],
        { key: "check-summary" },
      ),
    summary.length > 0 &&
      h(
        MouseLayout,
        { key: "summary-lines", flexDirection: "column", marginTop: 1 },
        summary.map((text, index) => h(Text, { key: `summary-${index}`, wrap: "wrap" }, text)),
      ),
    rowsForResult.length > 0 &&
      h(List, {
        key: `check-results-${kind}`,
        items: rowsForResult,
        maxVisible: Math.max(2, Math.min(8, rows - (compact ? 15 : 17))),
      }),
    kind === "tailwind" &&
      checkResult?.ok &&
      h(
        Text,
        {
          key: "tailwind-status",
          bold: true,
          color: checkResult.plan?.changed ? "yellow" : "green",
        },
        checkResult.plan?.changed
          ? "WARNING · explicit CSS bridge setup is pending."
          : "SUCCESS · explicit CSS bridge is already current.",
      ),
    kind === "tailwind" &&
      checkResult?.ok &&
      h(
        Text,
        { key: "tailwind-path", wrap: "wrap" },
        `CSS target: ${displayValue(checkResult.plan?.cssPath)}`,
      ),
  ]);
}
