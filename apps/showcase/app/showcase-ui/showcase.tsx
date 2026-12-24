"use client";

import * as React from "react";
import { OPTIONAL_COMPONENTS, REQUIRED_COMPONENTS } from "@prism-system/ui-core";
import { Input } from "@prism-system/ui-system-a";
import { getRegisteredSystem, registeredSystems } from "../registry";
import {
  AdditionalComponents,
  ComponentSearch,
  RequiredComponents,
  VariantDialog,
  type ComponentName,
} from "./catalog";
import { Foundations } from "./foundations";
import { AppShell, SystemCanvas, useShowcaseTheme } from "./header";
import { IconCatalog } from "./icon-catalog";
import { runtimeComponent } from "./system-theme";

export type ShowcaseTab = "required" | "additional" | "icons" | "foundations";

const tabs: Array<{ id: ShowcaseTab; label: string }> = [
  { id: "required", label: "Required" },
  { id: "additional", label: "Additional" },
  { id: "icons", label: "Icons" },
  { id: "foundations", label: "Foundations" },
];

const STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

export function Showcase({
  initialSystemId,
  initialTab,
}: {
  initialSystemId?: string;
  initialTab?: ShowcaseTab;
} = {}) {
  const [systemId, setSystemId] = React.useState(initialSystemId ?? registeredSystems[0]!.id);
  const [activeTab, setActiveTab] = React.useState<ShowcaseTab>(initialTab ?? "required");
  const [query, setQuery] = React.useState("");
  const [variantName, setVariantName] = React.useState<ComponentName | null>(null);
  const system = getRegisteredSystem(systemId);
  const theme = useShowcaseTheme(system);
  const counts: Partial<Record<ShowcaseTab, number>> = {
    required: REQUIRED_COMPONENTS.length,
    additional: OPTIONAL_COMPONENTS.filter((name) => runtimeComponent(system, name) !== null)
      .length,
    icons: system.manifest.publicApi["./icons"]?.length ?? 0,
  };

  React.useEffect(() => {
    if (initialSystemId) setSystemId(initialSystemId);
  }, [initialSystemId]);

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const searching = query.trim() !== "";

  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex(({ id }) => id === activeTab);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : STEPS[event.key]
            ? (index + STEPS[event.key]! + tabs.length) % tabs.length
            : null;
    if (next === null) return;
    event.preventDefault();
    setQuery("");
    setActiveTab(tabs[next]!.id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  const rail = (
    <>
      <Input
        size="sm"
        type="search"
        aria-label="Find a component"
        placeholder="Find a component"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />
      <div
        id="showcase-tabs"
        className="app-list"
        role="tablist"
        aria-label="Showcase sections"
        aria-orientation="vertical"
        onKeyDown={move}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`showcase-tab-${tab.id}`}
            type="button"
            role="tab"
            className="app-item"
            aria-selected={!searching && tab.id === activeTab}
            aria-controls="showcase-panel"
            tabIndex={tab.id === activeTab ? 0 : -1}
            onClick={() => {
              setQuery("");
              setActiveTab(tab.id);
            }}
          >
            <span>{tab.label}</span>
            {counts[tab.id] ? <span className="app-count">{counts[tab.id]}</span> : null}
          </button>
        ))}
      </div>
    </>
  );

  return (
    <>
      <AppShell
        place="components"
        system={system}
        systemLabel="Active system"
        onSystem={(id) => {
          setSystemId(id);
          // The address follows the choice, so a copied link opens the same system.
          const suffix = activeTab === "icons" ? "/icons" : "";
          window.history.replaceState(null, "", `/showcase/${id}${suffix}`);
        }}
        theme={theme}
        rail={rail}
        railLabel="Catalog"
      >
        <SystemCanvas
          system={system}
          caption={system.name}
          note={`v${system.version}`}
          id="showcase-panel"
          role="tabpanel"
          aria-labelledby={`showcase-tab-${activeTab}`}
        >
          <div className="showcase-panel">
            {searching ? (
              <ComponentSearch system={system} query={query} onOpenVariants={setVariantName} />
            ) : activeTab === "required" ? (
              <RequiredComponents system={system} onOpenVariants={setVariantName} />
            ) : activeTab === "additional" ? (
              <AdditionalComponents system={system} onOpenVariants={setVariantName} />
            ) : activeTab === "icons" ? (
              <IconCatalog system={system} />
            ) : (
              <Foundations system={system} mode={theme.mode} />
            )}
          </div>
        </SystemCanvas>
      </AppShell>
      <VariantDialog system={system} name={variantName} onClose={() => setVariantName(null)} />
    </>
  );
}
