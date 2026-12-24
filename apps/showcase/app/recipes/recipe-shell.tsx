"use client";

import * as React from "react";
import { getRegisteredSystem, registeredSystems, type RegisteredSystem } from "../registry";
import { AppShell, useShowcaseTheme } from "../showcase-ui/header";
import type { ThemeMode } from "../showcase-ui/system-theme";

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

/** The frame shared by the recipe list and one recipe: system, theme, and the rail. */
export function RecipeShell({
  rail,
  railLabel,
  children,
}: {
  rail: (system: RegisteredSystem) => React.ReactNode;
  railLabel: string;
  children: (context: { system: RegisteredSystem; mode: ThemeMode }) => React.ReactNode;
}) {
  const [systemId, setSystemId] = useAddressChoice("system", systemIds, systemIds[0]!);
  const system = getRegisteredSystem(systemId);
  const theme = useShowcaseTheme(system);

  return (
    <AppShell
      place="recipes"
      className="recipe-shell"
      system={system}
      systemLabel="Design system"
      onSystem={setSystemId}
      theme={theme}
      rail={rail(system)}
      railLabel={railLabel}
    >
      {children({ system, mode: theme.mode })}
    </AppShell>
  );
}
