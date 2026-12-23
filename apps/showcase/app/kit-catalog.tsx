"use client";

import { createCatalog, type SystemManifest } from "@prism-system/contract/catalog";
import Link from "next/link";
import * as React from "react";
import { componentKits, kitExampleLoaders } from "./component-kits";
import type { RegisteredSystem } from "./registry";

/** `owner#Name` of every component a project adds, whatever the active system. */
export const projectComponentIds = componentKits.flatMap((kit) =>
  Object.keys(kit.components).map((name) => `${kit.id}#${name}`),
);

/**
 * Calls back now and again after every stylesheet that arrives later. A project
 * component brings its stylesheet with its code, and React may attach it after
 * the code's own promise resolves, so anything that reads the loaded CSS has to
 * follow the stylesheets and not the promise.
 */
export function followStylesheets(read: () => void): () => void {
  const onLoad = (event: Event) => {
    if (event.target instanceof HTMLLinkElement && event.target.rel === "stylesheet") read();
  };
  document.addEventListener("load", onLoad, true);
  void Promise.allSettled(Object.values(kitExampleLoaders).map((load) => load()));
  read();
  return () => document.removeEventListener("load", onLoad, true);
}

const lazyExamples = Object.fromEntries(
  Object.entries(kitExampleLoaders).map(([key, load]) => [
    key,
    React.lazy(async () => ({ default: await load() })),
  ]),
);

/**
 * Components a project adds to Prism. Everything here comes from the kit
 * document and its own examples, so a new component needs no Showcase code.
 */
export function KitCatalog({ system, only }: { system: RegisteredSystem; only?: string[] }) {
  const components = React.useMemo(
    () =>
      createCatalog({
        manifests: [system.manifest as unknown as SystemManifest],
        kits: componentKits,
      }).components.filter((component) => component.origin === "kit"),
    [system.manifest],
  ).filter(({ id }) => !only || only.includes(id));
  if (components.length === 0) return null;

  const { Badge, Card, Text } = system.components;
  return (
    <section className="extension-catalog" id="project-components" aria-labelledby="kit-title">
      <div className="component-extension-heading">
        <h2 id="kit-title">Project components</h2>
      </div>
      <div className="extension-card-grid">
        {components.map(({ id, name, summary, owner, component, compatibility }) => {
          const [web] = compatibility;
          const missing = web
            ? [
                ...web.missingComponents,
                ...web.missingIcons,
                ...web.missingTokens,
                ...web.missingAdditional,
              ]
            : [];
          return (
            <article className="extension-entry" key={id} id={`kit-${owner}-${name}`}>
              <Card>
                <Card.Header>
                  <div className="extension-entry-heading">
                    <Card.Title>
                      <Link href={`/showcase/${system.id}/components/${owner}.${name}`}>
                        {name}
                      </Link>
                    </Card.Title>
                    <Badge variant="outline">{owner}</Badge>
                  </div>
                  <Card.Description>{summary}</Card.Description>
                </Card.Header>
                <Card.Content>
                  {web?.status === "ready" ? (
                    <KitExamples
                      system={system}
                      id={id}
                      examples={component.platforms.web?.examples ?? []}
                    />
                  ) : (
                    <Text role="status">
                      {web?.status === "missing-parts"
                        ? `${system.name} does not have: ${missing.join(", ")}.`
                        : "This component has no web version."}
                    </Text>
                  )}
                </Card.Content>
              </Card>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function KitExamples({
  system,
  id,
  examples,
}: {
  system: RegisteredSystem;
  id: string;
  examples: readonly { id: string; title: string }[];
}) {
  const { Heading, Text } = system.components;
  return examples.map((example) => {
    const Example = lazyExamples[`${id}/${example.id}`];
    return (
      <div className="extension-preview" key={example.id}>
        <Heading level={3}>{example.title}</Heading>
        <React.Suspense fallback={<Text role="status">Loading example…</Text>}>
          {Example && <Example />}
        </React.Suspense>
      </div>
    );
  });
}
