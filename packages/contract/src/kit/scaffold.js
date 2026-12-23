/**
 * Source for a new additional component.
 *
 * The result is a small component that already works: a titled region with two
 * sizes that takes every value from the active system. It passes
 * `inspectKitSources` as it is, and its author then replaces the content with
 * the real behavior. It starts as `experimental` and records no verification.
 */
import { CONTRACT_VERSION } from "../components.js";
import {
  COMPONENT_KIT_SCHEMA_URL,
  COMPONENT_KIT_SCHEMA_VERSION,
  additionalNameProblem,
} from "./manifest.js";

/** @import { Platform } from "../platforms.js" */
/** @import { ComponentKit, KitComponent, KitTarget } from "./types.js" */

/**
 * @typedef {object} ScaffoldOptions
 * @property {string} name PascalCase component name.
 * @property {string} summary One sentence that says what the component is for.
 * @property {string} [category]
 * @property {readonly Platform[]} [platforms] Defaults to web only.
 * @property {string} [directory] Folder of the component, relative to the kit file.
 * @property {string} [importPath] What product code writes after `from`.
 */

/**
 * `WeekStreak` -> `week-streak`.
 *
 * @param {string} name
 */
export function componentSlug(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * @param {string} name
 * @param {string} summary
 */
const typesSource = (name, summary) => `import type { ReactNode } from "react";

export type ${name}Size = "sm" | "md";

/** ${summary} These props mean the same on every platform. */
export interface ${name}SharedProps {
  /** Visible title. It also names the region for assistive technology. */
  title: string;
  size?: ${name}Size;
  children?: ReactNode;
}
`;

/**
 * @param {string} name
 * @param {string} slug
 */
const webSource = (name, slug) => `import * as React from "react";
import type { ${name}SharedProps } from "./${slug}.types";
import "./${slug}.css";

export interface ${name}Props
  extends ${name}SharedProps, Omit<React.ComponentPropsWithoutRef<"section">, "title" | "children"> {}

export const ${name} = React.forwardRef<HTMLElement, ${name}Props>(function ${name}(
  { title, size = "md", className, children, ...props },
  ref,
) {
  const titleId = React.useId();
  return (
    <section
      {...props}
      ref={ref}
      aria-labelledby={titleId}
      className={["${slug}", className].filter(Boolean).join(" ")}
      data-size={size}
    >
      <p className="${slug}-title" id={titleId}>
        {title}
      </p>
      {children}
    </section>
  );
});
`;

/** @param {string} slug */
const cssSource = (slug) => `.${slug} {
  display: grid;
  gap: var(--prism-spacing-scale-2);
  padding: var(--prism-spacing-scale-4);
  border: 1px solid var(--prism-color-border-default);
  border-radius: var(--prism-radius-lg);
  background: var(--prism-color-surface-raised);
  color: var(--prism-color-text-primary);
  font-family: var(--prism-typography-family-sans);
  font-size: var(--prism-typography-size-md);
  line-height: var(--prism-typography-line-height-normal);
}

.${slug}[data-size="sm"] {
  padding: var(--prism-spacing-scale-3);
  font-size: var(--prism-typography-size-sm);
}

.${slug}-title {
  margin: 0;
  font-weight: var(--prism-typography-weight-semibold);
}
`;

/**
 * @param {string} name
 * @param {string} slug
 */
const nativeSource = (
  name,
  slug,
) => `import { resolveTextStyle, usePrismTheme } from "@prism-system/native-core";
import { Text, View, type ViewProps } from "react-native";
import type { ${name}SharedProps } from "./${slug}.types";

export interface ${name}Props extends ${name}SharedProps, Omit<ViewProps, "children"> {}

export function ${name}({ title, size = "md", style, children, ...props }: ${name}Props) {
  const theme = usePrismTheme();
  const { colors, tokens } = theme;
  return (
    <View
      {...props}
      style={[
        {
          gap: tokens.spacing.scale[2],
          padding: tokens.spacing.scale[size === "sm" ? 3 : 4],
          borderWidth: 1,
          borderColor: colors.border.default,
          borderRadius: tokens.radius.lg,
          backgroundColor: colors.surface.raised,
        },
        style,
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[
          resolveTextStyle(tokens, { size: size === "sm" ? "sm" : "md", weight: "semibold" }, theme),
          { color: colors.text.primary },
        ]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}
`;

/**
 * @param {string} name
 * @param {string} modulePath
 */
const exampleSource = (name, modulePath) => `import { ${name} } from "${modulePath}";

export function ${name}Example() {
  return <${name} title="${name}" />;
}
`;

/**
 * @param {string} name
 * @param {string} summary
 * @param {string} importPath
 */
const docsSource = (name, summary, importPath) => `# ${name}

${summary}

\`\`\`tsx
import { ${name} } from "${importPath}";

<${name} title="${name}" />;
\`\`\`

| Prop       | Type             | Default | Meaning                                       |
| ---------- | ---------------- | ------- | --------------------------------------------- |
| \`title\`    | \`string\`         |         | Visible title and accessible name.            |
| \`size\`     | \`"sm" \\| "md"\`   | \`"md"\`  | Padding and text size.                        |
| \`children\` | \`ReactNode\`      |         | Content below the title.                      |

Colors, type, spacing, and radius come from the installed design system.
`;

/**
 * Build the files and the kit record of a new component. Paths are relative to
 * the kit file. Nothing is written; the caller decides whether a file may be
 * created.
 *
 * @param {ScaffoldOptions} options
 * @returns {{ files: { path: string, content: string }[], component: KitComponent }}
 */
export function scaffoldComponent({
  name,
  summary,
  category = "general",
  platforms = ["web"],
  directory,
  importPath,
}) {
  const problem = additionalNameProblem(name);
  if (problem) throw new Error(`"${name}" ${problem}`);
  if (summary.trim().length === 0) throw new Error("A component needs a one-sentence summary.");
  if (platforms.length === 0) throw new Error("A component needs at least one platform.");

  const slug = componentSlug(name);
  const folder = (directory ?? `./src/${slug}`).replace(/\/$/, "");
  if (!folder.startsWith("./") || folder.includes("..")) {
    throw new Error(`The component folder must stay inside the kit: ${folder}`);
  }
  const specifier = importPath ?? `${folder}/${slug}`;
  const files = [
    { path: `${folder}/${slug}.types.ts`, content: typesSource(name, summary) },
    { path: `${folder}/${slug}.md`, content: docsSource(name, summary, specifier) },
  ];

  /** @type {KitComponent["platforms"]} */
  const targets = {};
  for (const platform of platforms) {
    // Metro picks the `.native` file by itself, so both platforms share one import.
    const suffix = platform === "native" ? ".native" : "";
    const modulePath = `${folder}/${slug}${suffix}.tsx`;
    const examplePath = `${folder}/${slug}.example${suffix}.tsx`;
    if (platform === "web") {
      files.push(
        { path: modulePath, content: webSource(name, slug) },
        { path: `${folder}/${slug}.css`, content: cssSource(slug) },
      );
    } else {
      files.push({ path: modulePath, content: nativeSource(name, slug) });
    }
    files.push({ path: examplePath, content: exampleSource(name, `./${slug}`) });
    /** @type {KitTarget} */
    const target = {
      module: modulePath,
      import: specifier,
      examples: [
        { id: "default", title: "Default", module: examplePath, export: `${name}Example` },
      ],
      components: [],
      icons: [],
      tokens: [],
      dependencies: [],
      tests: [],
      verified: [],
    };
    targets[platform] = target;
  }

  return {
    files,
    component: {
      apiVersion: 1,
      status: "experimental",
      summary,
      category,
      variants: [],
      sizes: ["sm", "md"],
      members: [],
      accessibility: ["The region is named by its visible title."],
      docs: `${folder}/${slug}.md`,
      platforms: targets,
    },
  };
}

/**
 * An empty kit document for a project that has none yet.
 *
 * @param {{ id: string, name: string }} identity
 * @returns {ComponentKit}
 */
export function createComponentKit({ id, name }) {
  return {
    $schema: COMPONENT_KIT_SCHEMA_URL,
    schemaVersion: COMPONENT_KIT_SCHEMA_VERSION,
    contractVersion: CONTRACT_VERSION,
    id,
    name,
    components: {},
  };
}

/**
 * The kit with one more component. Throws instead of replacing an existing one.
 *
 * @param {ComponentKit} kit
 * @param {string} name
 * @param {KitComponent} component
 * @returns {ComponentKit}
 */
export function addComponentToKit(kit, name, component) {
  if (name in kit.components) throw new Error(`"${name}" already exists in "${kit.id}".`);
  return { ...kit, components: { ...kit.components, [name]: component } };
}
