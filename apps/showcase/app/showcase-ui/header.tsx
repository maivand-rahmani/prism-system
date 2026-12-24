"use client";

import { Button, Select } from "@prism-system/ui-system-a";
import * as React from "react";
import { AppNav, type Place } from "../app-nav";
import { registeredSystems, type RegisteredSystem } from "../registry";
import { applyTheme, readThemeFromDocument } from "../theme";
import { hasDarkTheme, shellThemeStyle, type ThemeMode } from "./system-theme";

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

/**
 * The frame of every catalog page, the same one Studio has: a slim top bar, a
 * rail on the left, and the work beside it. The frame is System A on every
 * page; the chosen system colors only what stands inside a `SystemCanvas`.
 */
export function AppShell({
  place,
  system,
  onSystem,
  systemLabel,
  theme,
  rail,
  railLabel,
  className,
  children,
}: {
  place: Place;
  system: RegisteredSystem;
  onSystem: (id: string) => void;
  systemLabel: string;
  theme: ShowcaseTheme;
  rail: React.ReactNode;
  railLabel: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <main
      className={`showcase-shell maivand-a-ui${className ? ` ${className}` : ""}`}
      data-system={system.id}
    >
      <header className="app-top" data-prism-density="compact">
        <AppNav current={place} systemId={system.id} />
        <Select value={system.id} onValueChange={onSystem}>
          <Select.Trigger size="sm" aria-label={systemLabel}>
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
        <span className="app-gap" />
        {theme.available && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={theme.mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            aria-pressed={theme.mode === "dark"}
            onClick={theme.toggle}
          >
            {theme.mode === "dark" ? "Light" : "Dark"}
          </Button>
        )}
      </header>
      <div className="app-body">
        <aside className="app-rail" aria-label={railLabel} data-prism-density="compact">
          {rail}
        </aside>
        <div className="app-content">{children}</div>
      </div>
    </main>
  );
}

/** A framed surface in the chosen system, set on the sunken floor of the frame. */
export function SystemCanvas({
  system,
  caption,
  note,
  className,
  children,
  ...rest
}: {
  system: RegisteredSystem;
  caption: string;
  note?: string;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="app-stage">
      <p className="app-caption">
        <span>{caption}</span>
        {note && <span className="app-caption-note">{note}</span>}
      </p>
      <div
        {...rest}
        className={`app-canvas showcase-theme ${system.uiClass}${className ? ` ${className}` : ""}`}
        style={shellThemeStyle(system)}
      >
        {children}
      </div>
    </div>
  );
}
