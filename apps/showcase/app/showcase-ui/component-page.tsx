"use client";

import { SEMANTIC_TOKENS } from "@prism-system/contract/tokens";
import { REQUIRED_COMPONENTS } from "@prism-system/ui-core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import type { ComponentPageData, ComponentRecord } from "../component-data";
import { KitExamples, followStylesheets } from "../kit-catalog";
import { getRegisteredSystem, type RegisteredSystem } from "../registry";
import { documentRules, findRootRules } from "../studio/preview/live-tokens";
import { kebab, readTokenUsage } from "../studio/preview/token-usage";
import { VariantExample, type ComponentName } from "./catalog";
import { ShowcaseHeader, useShowcaseTheme } from "./header";
import { OptionalSpecimen, type OptionalName } from "./optional-specimens";
import { RequiredSpecimen } from "./required-specimens";
import { states } from "./states";
import { runtimeComponent, shellThemeStyle } from "./system-theme";

const isRequired = (name: string) => (REQUIRED_COMPONENTS as readonly string[]).includes(name);

/** One component of one system: the same page for a contract and a project component. */
export function ComponentPage({
  systemId,
  segment,
  data,
}: {
  systemId: string;
  segment: string;
  data: ComponentPageData;
}) {
  const router = useRouter();
  const system = getRegisteredSystem(systemId);
  const theme = useShowcaseTheme(system);
  const { component, packages, recipes } = data;
  const { Badge, Heading, Text } = system.components;
  const shipped = component.availability.some((entry) => entry.platform === "web");
  return (
    <main
      className={`showcase-shell ${system.uiClass}`}
      data-system={system.id}
      style={shellThemeStyle(system)}
    >
      <ShowcaseHeader
        system={system}
        theme={theme}
        onSystem={(id) => router.push(`/showcase/${id}/components/${segment}`)}
      />
      <div className="showcase-panel component-page">
        <p className="component-page-link">
          <Link href={`/showcase/${system.id}`}>All components of {system.name}</Link>
        </p>
        <div className="component-page-title">
          <Heading level={1}>{component.name}</Heading>
          <Badge variant="outline">
            {component.origin === "kit"
              ? `Project component, ${component.owner}`
              : component.web === "required"
                ? "Required"
                : "Optional"}
          </Badge>
        </div>
        {component.summary && <Text>{component.summary}</Text>}

        <Section title="Example">
          {component.origin === "kit" ? (
            <KitExamples
              system={system}
              id={component.id}
              examples={shipped ? (component.component.platforms.web?.examples ?? []) : []}
            />
          ) : (
            <ContractExamples system={system} name={component.name} />
          )}
          {!shipped && <Text>{system.name} does not offer it on the web.</Text>}
        </Section>

        <Platforms system={system} component={component} packages={packages} />
        {shipped && <ImportLine component={component} packageName={packages.web} />}
        {shipped && (
          <Tokens system={system} name={component.name} isKit={component.origin === "kit"} />
        )}
        {recipes.length > 0 && (
          <Section title="Recipes that use it">
            <ul className="component-page-link">
              {recipes.map(({ id, title }) => (
                <li key={id}>
                  <Link href={`/recipes/${id}?system=${system.id}`}>{title}</Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {component.origin === "kit" && component.component.accessibility.length > 0 && (
          <Section title="Accessibility">
            <ul>
              {component.component.accessibility.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className="component-page-section">
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

function ContractExamples({ system, name }: { system: RegisteredSystem; name: ComponentName }) {
  const component = runtimeComponent(system, name);
  if (!component) return null;
  const { variants = [], sizes = [] } = system.manifest.components[name] ?? {};
  // The state matrix already shows variants and sizes where it knows them.
  const matrix = states[name]?.(component, system) ?? [];
  const shown = new Set(matrix.map((scenario) => scenario.id));
  const gallery = [
    ...variants.map((variant) => ({ id: `variant-${variant}`, variant, size: null })),
    ...sizes.map((size) => ({ id: `size-${size}`, variant: null, size })),
  ].filter(({ id }) => !shown.has(id));
  const Specimen = system.manifest.components[name] ? (
    isRequired(name) ? (
      <RequiredSpecimen system={system} name={name} />
    ) : (
      <OptionalSpecimen system={system} name={name as OptionalName} />
    )
  ) : null;
  return (
    <div className="component-page-examples">
      <div className="component-page-example is-main">{Specimen}</div>
      {gallery.map(({ id, variant, size }) => (
        <figure className="component-page-example" key={id}>
          <figcaption>{variant ?? size}</figcaption>
          <VariantExample system={system} name={name} variant={variant} size={size} />
        </figure>
      ))}
      {matrix.map((scenario) => (
        <figure className="component-page-example" key={scenario.id}>
          <figcaption>{scenario.id.replace(/^(?:variant|size)-/, "")}</figcaption>
          {scenario.node}
        </figure>
      ))}
    </div>
  );
}

const ENVIRONMENTS: Record<string, string> = {
  types: "types",
  render: "rendering tests",
  "ios-simulator": "iOS simulator",
  "android-emulator": "Android emulator",
  "ios-device": "iPhone",
  "android-device": "Android phone",
  visual: "visual tests",
  a11y: "accessibility tests",
};

const checkedIn = (verified: readonly string[]) =>
  verified.length > 0
    ? `Checked with ${verified.map((item) => ENVIRONMENTS[item] ?? item).join(", ")}.`
    : "Not checked in any environment yet.";

/** Availability comes from shipped manifests; the contract only says what to expect. */
function Platforms({
  system,
  component,
  packages,
}: {
  system: RegisteredSystem;
  component: ComponentRecord;
  packages: ComponentPageData["packages"];
}) {
  const { Badge } = system.components;
  const on = (platform: "web" | "native") =>
    component.availability.find((entry) => entry.platform === platform);
  const native = on("native");
  const verified = (native?.declaration as { verified?: string[] } | undefined)?.verified;
  const own = component.origin === "kit" ? component.component.platforms : null;
  const web = own?.web;
  const expectation = component.origin === "contract" ? component.native : null;
  const nativeText = native
    ? checkedIn(verified ?? [])
    : packages.native
      ? "The React Native package of this system does not have it."
      : own?.native
        ? "It has a React Native version, but this system has no native package."
        : "This system has no React Native package.";
  return (
    <Section title="Platforms">
      <dl className="component-page-facts">
        <dt>Web</dt>
        <dd>
          <Badge variant={on("web") ? "success" : "outline"}>
            {on("web") ? "Available" : "Not available"}
          </Badge>{" "}
          {web ? checkedIn(web.verified) : `Version ${system.version} of ${packages.web}.`}
        </dd>
        <dt>React Native</dt>
        <dd>
          <Badge variant={native ? "success" : "outline"}>
            {native ? "Available" : "Not available"}
          </Badge>{" "}
          {nativeText}
          {expectation?.note ? ` ${expectation.note}` : ""}
        </dd>
      </dl>
    </Section>
  );
}

function ImportLine({
  component,
  packageName,
}: {
  component: ComponentRecord;
  packageName: string;
}) {
  const from =
    component.origin === "kit" ? (component.component.platforms.web?.import ?? "") : packageName;
  return (
    <Section title="Import">
      <pre className="component-page-code" tabIndex={0} aria-label="Import">
        {`import { ${component.name} } from "${from}";`}
      </pre>
    </Section>
  );
}

function Tokens({
  system,
  name,
  isKit,
}: {
  system: RegisteredSystem;
  name: string;
  isKit: boolean;
}) {
  const [tokens, setTokens] = React.useState<string[] | null>(null);
  React.useEffect(() => {
    const paths = SEMANTIC_TOKENS.map(({ path }) =>
      path.startsWith("color.") ? `themes.light.${path}` : path,
    );
    const read = () => {
      const rules = documentRules();
      const root = findRootRules(rules, system.uiClass);
      if (!root) return;
      const usage = readTokenUsage({
        rules,
        root,
        uiClass: system.uiClass,
        paths,
        components: Object.keys(system.manifest.components),
        projectComponents: isKit ? [name] : [],
      });
      const found = paths.filter((path) => usage[path]?.components.includes(name));
      const waiting =
        isKit && !rules.some(({ selectorText }) => selectorText.includes(kebab(name)));
      if (!waiting) setTokens(found.map((path) => path.replace("themes.light.", "")));
    };
    if (isKit) return followStylesheets(read);
    read();
  }, [isKit, name, system]);
  return (
    <Section title="Tokens it reads">
      {tokens && tokens.length > 0 && <p className="component-page-tokens">{tokens.join(", ")}</p>}
      {tokens?.length === 0 && <p>It reads no token directly.</p>}
      <p className="component-page-link">
        <Link href={`/studio?system=${system.id}`}>Change them in Studio</Link>
      </p>
    </Section>
  );
}
