"use client";

import { SEMANTIC_TOKENS, type ResolvedTokens } from "@prism-system/contract/tokens";
import { REQUIRED_COMPONENTS } from "@prism-system/ui-core";
import * as React from "react";
import { componentKits, kitExampleLoaders } from "../../component-kits";
import { followStylesheets } from "../../kit-catalog";
import { getRegisteredSystem, type RegisteredSystem } from "../../registry";
import { OptionalSpecimen, type OptionalName } from "../../showcase-ui/optional-specimens";
import { RequiredSpecimen } from "../../showcase-ui/required-specimens";
import { states } from "../../showcase-ui/states";
import { runtimeComponent } from "../../showcase-ui/system-theme";
import {
  listen,
  type FromPreview,
  type PreviewState,
  type ToPreview,
  type TokenUsage,
} from "../channel";
import { STARTER_ID } from "../model/drafts";
import { COPY, directionOf } from "./copy";
import { createTokenWriter, documentRules, findRootRules, type RootRules } from "./live-tokens";
import { SCREENS } from "./screens";
import { starterSystem } from "./starter-system";
import { missingFonts, readTokenUsage } from "./token-usage";

const requiredNames: readonly string[] = REQUIRED_COMPONENTS;
const systemById = (id: string): RegisteredSystem =>
  id === STARTER_ID ? starterSystem : getRegisteredSystem(id);
const shippedTokens = (system: RegisteredSystem) => system.tokens as unknown as ResolvedTokens;

/** Token paths with the theme kept apart, since both themes share one variable. */
const USAGE_PATHS = SEMANTIC_TOKENS.map(({ path }) =>
  path.startsWith("color.") ? `themes.light.${path}` : path,
);

const lazyExamples = Object.fromEntries(
  Object.entries(kitExampleLoaders).map(([key, load]) => [
    key,
    React.lazy(async () => ({ default: await load() })),
  ]),
);

const post = (message: FromPreview) => window.parent.postMessage(message, window.location.origin);

/** Without Studio around it, the page is a plain preview chosen by its address. */
function stateFromAddress(): PreviewState {
  const query = new URLSearchParams(window.location.search);
  const locale = query.get("locale");
  return {
    systemId: query.get("system") ?? "system-a",
    tokens: null,
    theme: query.get("theme") === "dark" ? "dark" : "light",
    locale: locale === "fa" || locale === "ru" ? locale : "en",
    textScale: 1,
    view: query.get("view") ?? "screen:today",
    screenState: "ready",
    highlight: [],
  };
}

type Writer = ReturnType<typeof createTokenWriter>;

export function Preview() {
  const [state, setState] = React.useState<PreviewState | null>(null);
  const writers = React.useRef(new Map<string, Writer>());
  const targets = React.useRef(new Map<string, RootRules>());
  const [usage, setUsage] = React.useState<TokenUsage>({});
  const outline = React.useRef<CSSStyleSheet | null>(null);

  React.useEffect(() => {
    if (window.parent === window) {
      setState(stateFromAddress());
      return;
    }
    const stop = listen<ToPreview>(
      // Safari names this frame itself as the sender of what Studio posts from an
      // animation frame, so the origin and the name of the channel have to do.
      () => true,
      "prism-studio",
      (message) => setState(message.state),
    );
    post({ source: "prism-preview", type: "ready" });
    return stop;
  }, []);

  // Before paint, so a theme or a token never flashes its previous value.
  React.useLayoutEffect(() => {
    if (!state) return;
    const root = document.documentElement;
    root.dataset.prismTheme = state.theme;
    root.style.colorScheme = state.theme;
    root.dir = directionOf(state.locale);
    root.lang = state.locale;
    root.style.fontSize = state.textScale === 1 ? "" : `${state.textScale * 100}%`;
  }, [state]);

  React.useLayoutEffect(() => {
    if (!state) return;
    const system = systemById(state.systemId);
    if (!writers.current.has(system.id)) {
      const rules = documentRules();
      const target = findRootRules(rules, system.uiClass);
      if (!target) return;
      targets.current.set(system.id, target);
      writers.current.set(
        system.id,
        createTokenWriter(system.uiClass, target, shippedTokens(system)),
      );
    }
    writers.current.get(system.id)?.(state.tokens ?? shippedTokens(system));
  }, [state]);

  // Reading usage walks every rule, so it follows systems and stylesheets, not edits.
  const systemId = state?.systemId;
  React.useEffect(() => {
    if (!systemId) return;
    return followStylesheets(() => {
      const system = systemById(systemId);
      const target = targets.current.get(system.id);
      if (!target) return;
      const found = readTokenUsage({
        rules: documentRules(),
        root: target,
        uiClass: system.uiClass,
        paths: USAGE_PATHS,
        components: [
          ...Object.keys(system.manifest.components),
          ...Object.keys(system.manifest.extensions ?? {}),
        ],
        projectComponents: componentKits.flatMap((kit) => Object.keys(kit.components)),
      });
      setUsage(found);
      post({ source: "prism-preview", type: "usage", systemId, usage: found });
    });
  }, [systemId]);

  const families = state?.tokens?.typography.family;
  React.useEffect(() => {
    const tokens = state?.tokens;
    if (!tokens) return;
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) post({ source: "prism-preview", type: "fonts", missing: missingFonts(tokens) });
    });
    return () => {
      live = false;
    };
    // Only the families decide the answer, and measuring text is not free.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(families)]);

  React.useEffect(() => {
    if (!outline.current) {
      outline.current = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, outline.current];
    }
    const selectors = (state?.highlight ?? []).flatMap(
      (path) => usage[path.replace("themes.dark.", "themes.light.")]?.selectors ?? [],
    );
    outline.current.replaceSync(
      selectors.length > 0
        ? `:is(${[...new Set(selectors)].join(",")}){outline:2px solid #d6249f!important;outline-offset:2px!important}`
        : "",
    );
  }, [state, usage]);

  if (!state) return <main className="preview-root" aria-busy="true" />;
  const system = systemById(state.systemId);
  return (
    <main
      className={`preview-root ${system.uiClass}`}
      data-system={system.id}
      data-view={state.view}
      id="preview"
    >
      <View key={`${system.id}:${state.view}`} system={system} state={state} />
    </main>
  );
}

function View({ system, state }: { system: RegisteredSystem; state: PreviewState }) {
  const [kind, id = ""] = state.view.split(/:(.*)/s);
  if (kind === "screen") {
    const screen = SCREENS[id];
    if (!screen) return null;
    return <screen.Component system={system} copy={COPY[state.locale]} state={state.screenState} />;
  }
  if (kind === "component") {
    return (
      <div className="preview-page">
        {id.includes("#") ? (
          <ProjectComponent id={id} />
        ) : (
          <ComponentStates system={system} name={id} withStates />
        )}
      </div>
    );
  }
  return (
    <div className="preview-gallery">
      {Object.keys(system.manifest.components).map((name) => (
        <ComponentStates key={name} system={system} name={name} />
      ))}
      {componentKits.flatMap((kit) =>
        Object.keys(kit.components).map((name) => (
          <ProjectComponent key={`${kit.id}#${name}`} id={`${kit.id}#${name}`} first />
        )),
      )}
    </div>
  );
}

function ComponentStates({
  system,
  name,
  withStates = false,
}: {
  system: RegisteredSystem;
  name: string;
  withStates?: boolean;
}) {
  const component = runtimeComponent(system, name);
  const extra = component && withStates ? (states[name]?.(component, system) ?? []) : [];
  return (
    <section className="preview-component" aria-label={name}>
      <h2 className="preview-label">{name}</h2>
      {component ? (
        <div className="preview-specimen">
          {requiredNames.includes(name) ? (
            <RequiredSpecimen system={system} name={name} />
          ) : (
            <OptionalSpecimen system={system} name={name as OptionalName} />
          )}
        </div>
      ) : (
        <p className="preview-label">This package does not ship {name}.</p>
      )}
      {extra.map((scenario) => (
        <div className="preview-scenario" key={scenario.id}>
          <span className="preview-label">{scenario.id}</span>
          <div className="preview-specimen">{scenario.node}</div>
        </div>
      ))}
    </section>
  );
}

function ProjectComponent({ id, first = false }: { id: string; first?: boolean }) {
  const name = id.split("#")[1];
  const examples = Object.entries(lazyExamples).filter(([key]) => key.startsWith(`${id}/`));
  return (
    <section className="preview-component" aria-label={name}>
      <h2 className="preview-label">{name}</h2>
      {examples.slice(0, first ? 1 : undefined).map(([key, Example]) => (
        <div className="preview-scenario" key={key}>
          <React.Suspense fallback={<span role="status">Loading example…</span>}>
            <Example />
          </React.Suspense>
        </div>
      ))}
    </section>
  );
}
