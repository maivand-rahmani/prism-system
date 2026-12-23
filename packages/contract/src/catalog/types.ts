/** The shared catalog shape read by Showcase, Studio, the CLI, Recipes, and MCP. */
import type { CapabilityCategory, ComponentName } from "../components.js";
import type { IconName } from "../icons.js";
import type { NativeExpectation, NativeVerification, Platform } from "../platforms.js";

/** One problem found in a manifest or a recipe index. */
export interface CatalogIssue {
  /** Dot path of the offending value, or `""` for the document itself. */
  path: string;
  message: string;
}

export interface EffectsDeclaration {
  features: string[];
  rendering: string;
  reducedMotion: boolean;
  fallback?: string;
}

export interface EntrypointRequirement {
  name: string;
  kind: "dependency" | "peer";
  range: string;
  optional: boolean;
}

export interface ExtensionDeclaration {
  apiVersion: number;
  entrypoint: string;
  description: string;
  docs: string;
  example: string;
  effects?: EffectsDeclaration;
}

export interface ManifestComponent {
  variants: string[];
  sizes: string[];
  members: string[];
  effects?: EffectsDeclaration;
  description?: string;
  docs?: string;
  example?: string;
}

export interface NativeManifestComponent extends ManifestComponent {
  /** Environments in which this component's behavior really ran. May be empty. */
  verified: NativeVerification[];
  /** Differences from the contract's native expectation that are specific to this system. */
  differences?: string[];
}

interface ManifestBase {
  $schema: string;
  generated: string;
  contractVersion: number;
  id: string;
  name: string;
  package: string;
  version: string;
  exports: Record<string, unknown>;
  publicApi: Record<string, string[]>;
  entrypoints: Record<string, { requirements: EntrypointRequirement[] }>;
  extensions?: Record<string, ExtensionDeclaration>;
  docs: Record<string, string>;
}

/** The shipped manifest of a web package (schema 5). It has no `platform` field. */
export interface WebManifest extends ManifestBase {
  schemaVersion: number;
  platform?: undefined;
  components: Partial<Record<ComponentName, ManifestComponent>>;
  tokens: {
    groups: Record<string, string[]>;
    artifacts: Record<string, string>;
    names: { cssVariablePrefix: string; tailwindUtilityPrefix: string };
  };
}

/** The shipped manifest of a React Native package (native schema 1). */
export interface NativeManifest extends ManifestBase {
  schemaVersion: 1;
  platform: "native";
  /** Id of the design system whose visual language this package implements. */
  system: string;
  components: Partial<Record<ComponentName, NativeManifestComponent>>;
  tokens: {
    groups: Record<string, string[]>;
    artifacts: { typescript: string };
    /** The exact web release and token decisions this package was generated from. */
    source: { package: string; version: string; fingerprint: string };
  };
}

export type SystemManifest = WebManifest | NativeManifest;

export type RecipeCategory =
  | "layout"
  | "navigation"
  | "dashboard"
  | "form"
  | "auth"
  | "settings"
  | "list"
  | "table"
  | "information";

export type RecipeState = "default" | "loading" | "empty" | "error" | "success";

/** Checks that really ran for a recipe on a platform. */
export type RecipeVerification = NativeVerification | "visual" | "a11y";

/** One platform's implementation of a recipe. */
export interface RecipeTarget {
  /** Package-relative path of the copyable source. */
  source: string;
  /** Named export that renders the recipe. */
  export: string;
  /** Every contract component the source uses, in canonical order. */
  components: ComponentName[];
  /** Every canonical icon the source uses, in canonical order. */
  icons: IconName[];
  /** Packages the source needs besides React and the design system. */
  dependencies: { name: string; range: string }[];
  verified: RecipeVerification[];
}

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  category: RecipeCategory;
  /** States the example can show. Always includes `default`. */
  states: RecipeState[];
  supports: { darkTheme: boolean; rtl: boolean; responsive: boolean };
  /** What the composition guarantees for keyboard, focus, and screen readers. */
  accessibility: string[];
  /** A platform is present only when a real implementation exists. */
  platforms: Partial<Record<Platform, RecipeTarget>>;
}

/** The generated `recipes.json` shipped by the recipes package. */
export interface RecipeIndex {
  $schema: string;
  schemaVersion: 1;
  generated: string;
  contractVersion: number;
  package: string;
  version: string;
  recipes: Recipe[];
}

/** Whether one installed package can render one recipe. */
export interface RecipeCompatibility {
  system: string;
  platform: Platform;
  package: string;
  /**
   * `ready` — everything the source uses is declared by the package;
   * `missing-parts` — the listed components or icons are not declared;
   * `no-implementation` — the recipe has no source for this platform.
   */
  status: "ready" | "missing-parts" | "no-implementation";
  missingComponents: ComponentName[];
  missingIcons: IconName[];
}

/** One platform package of a design system. */
export interface CatalogPackage {
  system: string;
  platform: Platform;
  package: string;
  version: string;
  name: string;
  components: ComponentName[];
  icons: IconName[];
  extensions: string[];
  tokenGroups: Record<string, string[]>;
  /** Base-set components this package does not declare. */
  missingBase: ComponentName[];
  tokenSource?: NativeManifest["tokens"]["source"];
}

export interface CatalogSystem {
  id: string;
  name: string;
  packages: Partial<Record<Platform, CatalogPackage>>;
}

export interface CatalogAvailability {
  system: string;
  platform: Platform;
  package: string;
  declaration: ManifestComponent | NativeManifestComponent;
}

export interface CatalogComponent {
  name: ComponentName;
  summary: string;
  categories: CapabilityCategory[];
  web: "required" | "optional";
  native: NativeExpectation;
  /** Only packages whose manifest declares the component. */
  availability: CatalogAvailability[];
}

export interface CatalogRecipe extends Recipe {
  compatibility: RecipeCompatibility[];
}

export interface Catalog {
  catalogVersion: 1;
  contractVersion: number;
  systems: CatalogSystem[];
  components: CatalogComponent[];
  recipes: CatalogRecipe[];
}
