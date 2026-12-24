"use client";

import { SEMANTIC_TOKENS } from "@prism-system/contract/tokens";
import { OPTIONAL_COMPONENTS, REQUIRED_COMPONENTS } from "@prism-system/ui-core";
import { Badge, Heading, Text } from "@prism-system/ui-system-a";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import type { ComponentPageData, ComponentRecord } from "../component-data";
import { KitExamples, followStylesheets, projectComponentIds } from "../kit-catalog";
import { getRegisteredSystem, type RegisteredSystem } from "../registry";
import { documentRules, findRootRules } from "../studio/preview/live-tokens";
import { kebab, readTokenUsage } from "../studio/preview/token-usage";
import { componentHref, VariantExample, type ComponentName } from "./catalog";
import { AppShell, SystemCanvas, useShowcaseTheme } from "./header";
import { OptionalSpecimen, type OptionalName } from "./optional-specimens";
import { RequiredSpecimen } from "./required-specimens";
import { states } from "./states";
import { runtimeComponent } from "./system-theme";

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
  const shipped = component.availability.some((entry) => entry.platform === "web");
  return (
    <AppShell
      place="components"
      system={system}
      systemLabel="Active system"
      theme={theme}
      onSystem={(id) => router.push(`/showcase/${id}/components/${segment}`)}
      rail={<ComponentIndex system={system} segment={segment} />}
      railLabel="Components"
    >
      <div className="component-page">
        <div className="component-page-head">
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
        </div>

        <Section title="Example">
          <SystemCanvas system={system} caption={system.name} note={`v${system.version}`}>
            {component.origin === "kit" ? (
              <KitExamples
                system={system}
                id={component.id}
                examples={shipped ? (component.component.platforms.web?.examples ?? []) : []}
              />
            ) : (
              <ContractExamples system={system} name={component.name} />
            )}
            {!shipped && <p>{system.name} does not offer it on the web.</p>}
          </SystemCanvas>
        </Section>

        <Platforms system={system} component={component} packages={packages} />
        {shipped && <ImportLine component={component} packageName={packages.web} />}
        {shipped && (
          <Tokens system={system} name={component.name} isKit={component.origin === "kit"} />
        )}
        {recipes.length > 0 && (
          <Section title="Recipes that use it">
            <ul className="component-page-chips component-page-link">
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
    </AppShell>
  );
}

/** Every component of this system, one press away from the one on screen. */
function ComponentIndex({ system, segment }: { system: RegisteredSystem; segment: string }) {
  const shipped = (name: string) => runtimeComponent(system, name) !== null;
  const groups = [
    { title: "Required", ids: [...REQUIRED_COMPONENTS] as string[] },
    { title: "Optional", ids: OPTIONAL_COMPONENTS.filter(shipped) as string[] },
    { title: "Project", ids: projectComponentIds },
  ].filter(({ ids }) => ids.length > 0);
  const current = React.useRef<HTMLAnchorElement>(null);
  // The index is long; keep the open component in sight without moving the page.
  React.useEffect(() => {
    const link = current.current;
    const rail = link?.closest<HTMLElement>(".app-rail");
    if (link && rail) rail.scrollTop = link.offsetTop - rail.clientHeight / 2;
  }, [segment]);
  return (
    <nav className="app-index" aria-label="All components">
      {groups.map(({ title, ids }) => (
        <div key={title}>
          <p className="app-group">{title}</p>
          <ul className="app-list">
            {ids.map((id) => {
              const here = id.replace("#", ".") === segment;
              return (
                <li key={id}>
                  <Link
                    // A long index would fetch every page at once.
                    prefetch={false}
                    className="app-item"
                    ref={here ? current : undefined}
                    href={componentHref(system.id, id)}
                    aria-current={here ? "page" : undefined}
                  >
                    {id.split("#").pop()}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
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
      {tokens && tokens.length > 0 && (
        <ul className="component-page-chips component-page-tokens">
          {tokens.map((token) => (
            <li key={token}>{token}</li>
          ))}
        </ul>
      )}
      {tokens?.length === 0 && <p>It reads no token directly.</p>}
      <p className="component-page-link">
        <Link href={`/studio?system=${system.id}`}>Change them in Studio</Link>
      </p>
    </Section>
  );
}
