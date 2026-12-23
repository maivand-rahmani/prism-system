"use client";

import { createCatalog, type SystemManifest } from "@prism-system/contract/catalog";
import * as React from "react";
import { componentKits, kitExampleLoaders } from "./component-kits";
import type { RegisteredSystem } from "./registry";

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
export function KitCatalog({ system }: { system: RegisteredSystem }) {
  const components = React.useMemo(
    () =>
      createCatalog({
        manifests: [system.manifest as unknown as SystemManifest],
        kits: componentKits,
      }).components.filter((component) => component.origin === "kit"),
    [system.manifest],
  );
  if (components.length === 0) return null;

  const { Badge, Card, Heading, Text } = system.components;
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
                    <Card.Title>{name}</Card.Title>
                    <Badge variant="outline">{component.status}</Badge>
                  </div>
                  <Card.Description>{summary}</Card.Description>
                </Card.Header>
                <Card.Content>
                  {web?.status === "ready" ? (
                    component.platforms.web?.examples.map((example) => {
                      const Example = lazyExamples[`${id}/${example.id}`];
                      return (
                        <div className="extension-preview" key={example.id}>
                          <Heading level={3}>{example.title}</Heading>
                          <React.Suspense fallback={<Text role="status">Loading example…</Text>}>
                            {Example && <Example />}
                          </React.Suspense>
                        </div>
                      );
                    })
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
