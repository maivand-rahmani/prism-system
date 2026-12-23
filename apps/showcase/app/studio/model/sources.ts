import type { TokenDocument } from "./document";

/** One design system Studio can open, as its repository files describe it. */
export type StudioSystem = {
  id: string;
  name: string;
  version: string;
  packageName: string;
  packagePath: string;
  uiClass: string;
  tokensExport: string;
  source: TokenDocument;
  /** Contract components the web package ships. */
  components: string[];
  native: { package: string; tokensExport: string; components: string[] } | null;
};

export type StudioSources = {
  systems: StudioSystem[];
  /** The token source a package from `templates/design-system` starts with. */
  template: { source: TokenDocument; components: string[] };
  /** Ids the generator refuses for a new system. */
  reservedIds: string[];
};
