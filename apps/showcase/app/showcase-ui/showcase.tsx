"use client";

import * as React from "react";
import { REQUIRED_COMPONENTS } from "@prism-system/ui-core";
import { getRegisteredSystem, registeredSystems } from "../registry";
import {
  AdditionalComponents,
  ComponentSearch,
  RequiredComponents,
  VariantDialog,
  type ComponentName,
} from "./catalog";
import { Foundations } from "./foundations";
import { IconCatalog } from "./icon-catalog";
import { ShowcaseHeader, useShowcaseTheme } from "./header";
import { shellThemeStyle, withParts } from "./system-theme";

export type ShowcaseTab = "required" | "additional" | "icons" | "foundations";

const tabs: Array<{ id: ShowcaseTab; label: string }> = [
  { id: "required", label: "Required" },
  { id: "additional", label: "Additional" },
  { id: "icons", label: "Icons" },
  { id: "foundations", label: "Foundations" },
];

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
  const { Badge, Input } = system.components;
  const Tabs = withParts(system.components.Tabs, "List", "Trigger", "Content");
  const iconCount = system.manifest.publicApi["./icons"]?.length ?? 0;

  React.useEffect(() => {
    if (initialSystemId) setSystemId(initialSystemId);
  }, [initialSystemId]);

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const searching = query.trim() !== "";

  return (
    <main
      className={`showcase-shell ${system.uiClass}`}
      data-system={system.id}
      style={shellThemeStyle(system)}
    >
      <ShowcaseHeader
        system={system}
        onSystem={(id) => {
          setSystemId(id);
          // The address follows the choice, so a copied link opens the same system.
          const suffix = activeTab === "icons" ? "/icons" : "";
          window.history.replaceState(null, "", `/showcase/${id}${suffix}`);
        }}
        theme={theme}
      >
        <div className="showcase-search">
          <Input
            type="search"
            aria-label="Find a component"
            placeholder="Find a component"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </div>
      </ShowcaseHeader>

      {searching && (
        <div className="showcase-panel">
          <ComponentSearch system={system} query={query} onOpenVariants={setVariantName} />
        </div>
      )}
      <div className="showcase-tabs" hidden={searching}>
        <Tabs
          value={activeTab}
          onValueChange={(value: string) => setActiveTab(value as ShowcaseTab)}
        >
          <Tabs.List id="showcase-tabs" aria-label="Showcase sections">
            {tabs.map((tab) => (
              <Tabs.Trigger key={tab.id} value={tab.id} type="button">
                {tab.label}
                {tab.id === "required" && (
                  <Badge variant="outline" size="sm">
                    {REQUIRED_COMPONENTS.length}
                  </Badge>
                )}
                {tab.id === "icons" && iconCount > 0 && (
                  <Badge variant="outline" size="sm">
                    {iconCount}
                  </Badge>
                )}
              </Tabs.Trigger>
            ))}
            <span className="showcase-tab-spacer" role="presentation" />
            <span className="system-version" role="presentation">
              v{system.version}
            </span>
          </Tabs.List>

          <Tabs.Content value="required">
            <div className="showcase-panel">
              {activeTab === "required" && (
                <RequiredComponents system={system} onOpenVariants={setVariantName} />
              )}
            </div>
          </Tabs.Content>
          <Tabs.Content value="additional">
            <div className="showcase-panel">
              {activeTab === "additional" && (
                <AdditionalComponents system={system} onOpenVariants={setVariantName} />
              )}
            </div>
          </Tabs.Content>
          <Tabs.Content value="icons">
            <div className="showcase-panel">
              {activeTab === "icons" && <IconCatalog system={system} />}
            </div>
          </Tabs.Content>
          <Tabs.Content value="foundations">
            <div className="showcase-panel">
              {activeTab === "foundations" && <Foundations system={system} mode={theme.mode} />}
            </div>
          </Tabs.Content>
        </Tabs>
      </div>

      <VariantDialog system={system} name={variantName} onClose={() => setVariantName(null)} />
    </main>
  );
}
