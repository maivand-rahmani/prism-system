import * as React from "react";
import { createRoot } from "react-dom/client";
import { productScenarios, type Product } from "../../apps/showcase/app/product-scenarios";
import type { RegisteredSystem } from "../../apps/showcase/app/registry";
import { OptionalSpecimen } from "../../apps/showcase/app/showcase-ui/optional-specimens";
import { RequiredSpecimen } from "../../apps/showcase/app/showcase-ui/required-specimens";
import { states } from "../../apps/showcase/app/showcase-ui/states";
import { runtimeComponent, tokenAt } from "../../apps/showcase/app/showcase-ui/system-theme";

type OptionalSpecimenName = React.ComponentProps<typeof OptionalSpecimen>["name"];

/**
 * One deterministic page per packed system.
 *
 * Query parameters: `component` (one canonical name; every declared component
 * when omitted), `theme`, `dir`, `density`, and `states=0` to show only the
 * Showcase specimen. A name of a product component (a system's `./product`
 * entrypoint) shows its Showcase scenario; those are never part of the whole page. Behavior tests address one component at a time, so focus
 * and overlays never leak between scenarios.
 */
export function mountHarness(
  system: RegisteredSystem,
  requiredNames: readonly string[],
  product?: Product,
) {
  const query = new URLSearchParams(window.location.search);
  const root = document.documentElement;
  root.dataset.prismTheme = query.get("theme") === "dark" ? "dark" : "light";
  root.style.colorScheme = root.dataset.prismTheme;
  root.dir = query.get("dir") === "rtl" ? "rtl" : "ltr";
  // The page paints the theme canvas, so contrast is measured where it happens.
  const tokens = system.tokens as unknown as Record<string, unknown>;
  const canvas = tokenAt(tokens, `themes.${root.dataset.prismTheme}.color.surface.canvas`);
  document.body.style.background = String(canvas);
  const density = query.get("density");
  if (density) root.dataset.prismDensity = density;

  const only = query.get("component");
  const names = Object.keys(system.manifest.components).filter((name) => !only || name === only);
  const Scene = product && only ? productScenarios[only] : undefined;
  const withStates = query.get("states") !== "0";
  document.title = `${system.name} · ${only ?? "all components"}`;

  const container = document.getElementById("root");
  if (!container) throw new Error("harness root is missing");
  createRoot(container).render(
    <React.StrictMode>
      <main className={`quality-page ${system.uiClass}`} data-system={system.id}>
        <h1>{only ?? system.name}</h1>
        {names.map((name) => (
          <ComponentSection
            key={name}
            system={system}
            name={name}
            required={requiredNames.includes(name)}
            withStates={withStates}
          />
        ))}
        {product && only && Scene ? (
          <section className="quality-component" data-component={only}>
            <h2>{only}</h2>
            <Scene product={product} ui={system.components} />
          </section>
        ) : null}
      </main>
    </React.StrictMode>,
  );
}

function ComponentSection({
  system,
  name,
  required,
  withStates,
}: {
  system: RegisteredSystem;
  name: string;
  required: boolean;
  withStates: boolean;
}) {
  const component = runtimeComponent(system, name);
  const extra = component && withStates ? (states[name]?.(component, system) ?? []) : [];
  return (
    <section className="quality-component" data-component={name} aria-labelledby={`title-${name}`}>
      <h2 id={`title-${name}`}>{name}</h2>
      <div className="quality-scenario" data-scenario="specimen">
        {required ? (
          <RequiredSpecimen system={system} name={name} />
        ) : (
          <OptionalSpecimen system={system} name={name as OptionalSpecimenName} />
        )}
      </div>
      {extra.map((scenario) => (
        <div className="quality-scenario" key={scenario.id} data-scenario={scenario.id}>
          {scenario.node}
        </div>
      ))}
    </section>
  );
}
