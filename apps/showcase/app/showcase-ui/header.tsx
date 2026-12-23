"use client";

import * as React from "react";
import { AppNav } from "../app-nav";
import { registeredSystems, type RegisteredSystem } from "../registry";
import { applyTheme, readThemeFromDocument } from "../theme";
import { hasDarkTheme, withParts, type ThemeMode } from "./system-theme";

export type ShowcaseTheme = { mode: ThemeMode; toggle: () => void; available: boolean };

export function useShowcaseTheme(system: RegisteredSystem): ShowcaseTheme {
  const [mode, setMode] = React.useState<ThemeMode>("light");
  const [ready, setReady] = React.useState(false);
  const available = hasDarkTheme(system);

  // The boot script already resolved the saved or OS theme before paint; mirror
  // it into React without writing a preference the user never expressed.
  React.useEffect(() => {
    setMode(readThemeFromDocument());
    setReady(true);
  }, []);

  React.useEffect(() => {
    if (ready) applyTheme(mode, { persist: false });
  }, [mode, ready]);

  React.useEffect(() => {
    if (!available && mode === "dark") setMode("light");
  }, [available, mode]);

  return {
    mode,
    available,
    toggle: () => {
      const next = mode === "dark" ? "light" : "dark";
      setMode(next);
      applyTheme(next);
    },
  };
}

export function ShowcaseHeader({
  system,
  onSystem,
  theme,
  children,
}: {
  system: RegisteredSystem;
  onSystem: (id: string) => void;
  theme: ShowcaseTheme;
  children?: React.ReactNode;
}) {
  const { Button } = system.components;
  const Select = withParts(system.components.Select, "Trigger", "Value", "Content", "Item");
  return (
    <header className="showcase-header">
      <AppNav current="components" systemId={system.id} />
      <div className="showcase-actions">
        {children}
        <div className="system-picker-label">
          <span id="active-system-label">Active system</span>
          <Select value={system.id} onValueChange={onSystem}>
            <Select.Trigger aria-labelledby="active-system-label" size="lg">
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
        {theme.available && (
          <Button
            type="button"
            className="showcase-theme-toggle"
            variant="ghost"
            size="lg"
            aria-label={theme.mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            aria-pressed={theme.mode === "dark"}
            onClick={theme.toggle}
          >
            {theme.mode === "dark" ? "Light" : "Dark"}
          </Button>
        )}
      </div>
    </header>
  );
}
