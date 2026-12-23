"use client";

import * as React from "react";
import { getRegisteredSystem, registeredSystems, type RegisteredSystem } from "../registry";
import {
  hasDarkTheme,
  shellThemeStyle,
  withParts,
  type ThemeMode,
} from "../showcase-ui/system-theme";
import { applyTheme, readThemeFromDocument } from "../theme";

/** Read a choice from the address, so a page can be shared as it looks. */
export function useAddressChoice(name: string, allowed: readonly string[], fallback: string) {
  const [value, setValue] = React.useState(fallback);
  React.useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get(name);
    if (requested && allowed.includes(requested)) setValue(requested);
    // The address is read once; later changes come from the page itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choose = React.useCallback(
    (next: string) => {
      setValue(next);
      const url = new URL(window.location.href);
      url.searchParams.set(name, next);
      window.history.replaceState(null, "", url);
    },
    [name],
  );
  return [value, choose] as const;
}

const systemIds = registeredSystems.map(({ id }) => id);

/** The frame shared by the recipe list and one recipe: system, theme, and the way back. */
export function RecipeShell({
  children,
}: {
  children: (context: { system: RegisteredSystem; mode: ThemeMode }) => React.ReactNode;
}) {
  const [systemId, setSystemId] = useAddressChoice("system", systemIds, systemIds[0]!);
  const [mode, setMode] = React.useState<ThemeMode>("light");
  const system = getRegisteredSystem(systemId);
  const Select = withParts(system.components.Select, "Trigger", "Value", "Content", "Item");
  const { Button, Link } = system.components;

  // The boot script already applied the saved or system theme before paint.
  React.useEffect(() => setMode(readThemeFromDocument()), []);

  return (
    <div
      className={`showcase-shell recipe-shell ${system.uiClass}`}
      data-system={system.id}
      style={shellThemeStyle(system)}
    >
      <header className="showcase-header">
        <nav className="recipe-path" aria-label="Showcase">
          <Link href={`/showcase/${system.id}`}>Components</Link>
          <Link href={`/recipes?system=${system.id}`}>Recipes</Link>
        </nav>
        <div className="showcase-actions">
          <div className="system-picker-label">
            <span id="recipe-system-label">Design system</span>
            <Select value={system.id} onValueChange={setSystemId}>
              <Select.Trigger aria-labelledby="recipe-system-label" size="lg">
                <Select.Value>{system.name}</Select.Value>
              </Select.Trigger>
              <Select.Content>
                {registeredSystems.map((item) => (
                  <Select.Item key={item.id} value={item.id}>
                    {item.name}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </div>
          {hasDarkTheme(system) && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              aria-pressed={mode === "dark"}
              onClick={() => {
                const next = mode === "dark" ? "light" : "dark";
                setMode(next);
                applyTheme(next);
              }}
            >
              Dark theme
            </Button>
          )}
        </div>
      </header>
      {children({ system, mode })}
    </div>
  );
}
