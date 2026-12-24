"use client";

import { Button, Heading, Select, Stack, Tabs, Text } from "@prism-system/ui-system-a";
import Link from "next/link";
import * as React from "react";
import type { Platform } from "@prism-system/contract";
import { RECIPE_CATEGORIES } from "@prism-system/contract/catalog";
import type { CatalogRecipe } from "@prism-system/contract/catalog";
import type { RecipeFile } from "@prism-system/recipes";
import { registeredSystems, type RegisteredSystem } from "../registry";
import type { ThemeMode } from "../showcase-ui/system-theme";
import { categoryTitles } from "./recipe-list";
import {
  getRecipe,
  loadFiles,
  missingParts,
  packageOn,
  recipeOwner,
  recipes,
} from "./recipe-library";
import { RecipeShell, useAddressChoice } from "./recipe-shell";

const widths = [
  { value: "phone", label: "Phone, 390 px", width: "390px" },
  { value: "tablet", label: "Tablet, 820 px", width: "820px" },
  { value: "full", label: "Full width", width: "100%" },
];
const locales = [
  { value: "en", label: "English, left to right" },
  { value: "fa", label: "Dari, right to left" },
];
const platformLabels: Record<Platform, string> = { web: "Web", native: "React Native" };
const stateLabels: Record<string, string> = {
  default: "Default",
  loading: "Loading",
  empty: "Empty",
  error: "Error",
  success: "Success",
};
const valuesOf = (options: { value: string }[]) => options.map(({ value }) => value);

const groups = RECIPE_CATEGORIES.map((category) => ({
  category,
  title: categoryTitles[category],
  entries: recipes.filter((recipe) => recipe.category === category),
})).filter(({ entries }) => entries.length > 0);

/** Every recipe, one press away from the one on screen. */
function RecipeIndex({ system, current }: { system: RegisteredSystem; current: string }) {
  return (
    <nav className="app-index" aria-label="All recipes">
      <Link prefetch={false} className="app-item" href={`/recipes?system=${system.id}`}>
        All recipes
      </Link>
      {groups.map(({ category, title, entries }) => (
        <div key={category}>
          <p className="app-group">{title}</p>
          <ul className="app-list">
            {entries.map((recipe) => (
              <li key={recipe.id}>
                <Link
                  prefetch={false}
                  className="app-item"
                  href={`/recipes/${recipe.id}?system=${system.id}`}
                  aria-current={recipe.id === current ? "page" : undefined}
                >
                  {recipe.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function RecipeView({ id }: { id: string }) {
  const recipe = getRecipe(id);
  if (!recipe) return null;
  return (
    <RecipeShell
      railLabel="Recipes"
      rail={(system) => <RecipeIndex system={system} current={id} />}
    >
      {({ system, mode }) => <RecipePage recipe={recipe} system={system} mode={mode} />}
    </RecipeShell>
  );
}

function RecipePage({
  recipe,
  system,
  mode,
}: {
  recipe: CatalogRecipe;
  system: RegisteredSystem;
  mode: ThemeMode;
}) {
  const missing = missingParts(recipe, system);
  // Every system has its own Tabs, so the open tab must outlive a switch.
  const [tab, setTab] = useAddressChoice("tab", ["preview", "code", "details"], "preview");
  return (
    <div className="recipe-page is-single">
      <div className="recipe-head">
        <Heading level={1}>{recipe.title}</Heading>
        <Text>{recipe.summary}</Text>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <Tabs.List aria-label="Recipe">
          <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
          <Tabs.Trigger value="code">Code</Tabs.Trigger>
          <Tabs.Trigger value="details">Details</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="preview">
          {missing.length === 0 ? (
            <Preview recipe={recipe} system={system} mode={mode} />
          ) : (
            <MissingParts recipe={recipe} system={system} missing={missing} />
          )}
        </Tabs.Content>
        <Tabs.Content value="code">
          <Code recipe={recipe} system={system} />
        </Tabs.Content>
        <Tabs.Content value="details">
          <Details recipe={recipe} />
        </Tabs.Content>
      </Tabs>
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = React.useId();
  return (
    <div className="recipe-choice">
      <span id={id}>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <Select.Trigger size="sm" aria-labelledby={id}>
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          {options.map((option) => (
            <Select.Item key={option.value} value={option.value}>
              {option.label}
            </Select.Item>
          ))}
        </Select.Content>
      </Select>
    </div>
  );
}

function Preview({
  recipe,
  system,
  mode,
}: {
  recipe: CatalogRecipe;
  system: RegisteredSystem;
  mode: ThemeMode;
}) {
  const states = recipe.states.map((value) => ({ value, label: stateLabels[value] ?? value }));
  const [state, setState] = useAddressChoice("state", valuesOf(states), "default");
  const [width, setWidth] = useAddressChoice("width", valuesOf(widths), "full");
  const [locale, setLocale] = useAddressChoice("locale", valuesOf(locales), "en");
  const query = new URLSearchParams({ system: system.id, state, locale, theme: mode });
  const address = `/recipes/${recipe.id}/preview?${query}`;
  return (
    <div className="recipe-preview">
      <div className="recipe-toolbar">
        {states.length > 1 && (
          <Choice label="State" value={state} options={states} onChange={setState} />
        )}
        <Choice label="Width" value={width} options={widths} onChange={setWidth} />
        <Choice label="Language" value={locale} options={locales} onChange={setLocale} />
        <Link className="recipe-open" href={address} target="_blank">
          Open on its own page
        </Link>
      </div>
      <div className="app-stage">
        <p className="app-caption">
          <span>{system.name}</span>
          <span className="app-caption-note">
            {widths.find(({ value }) => value === width)?.label}
          </span>
        </p>
        {/* A frame gives the recipe a real viewport, so its own media queries answer. */}
        <iframe
          className="recipe-frame"
          title={`${recipe.title}, live example`}
          src={address}
          style={{ width: widths.find(({ value }) => value === width)?.width }}
        />
      </div>
    </div>
  );
}

function MissingParts({
  recipe,
  system,
  missing,
}: {
  recipe: CatalogRecipe;
  system: RegisteredSystem;
  missing: string[];
}) {
  // `Alert` may be the very part that is missing, so only required components appear here.
  const ready = registeredSystems.filter((item) => missingParts(recipe, item).length === 0);
  return (
    <Stack>
      <Heading level={2}>{system.name} cannot show this recipe</Heading>
      <Text>
        It does not have {missing.join(", ")}. The recipe works with{" "}
        {ready.map(({ name }) => name).join(", ")}.
      </Text>
    </Stack>
  );
}

function Code({ recipe, system }: { recipe: CatalogRecipe; system: RegisteredSystem }) {
  const platforms = Object.keys(recipe.platforms).map((value) => ({
    value,
    label: platformLabels[value as Platform],
  }));
  const [platform, setPlatform] = useAddressChoice("platform", valuesOf(platforms), "web");
  const [files, setFiles] = React.useState<RecipeFile[]>([]);
  const [copied, setCopied] = React.useState<string | null>(null);
  const systemPackage = packageOn(platform as Platform, system);

  React.useEffect(() => {
    let current = true;
    setCopied(null);
    setFiles([]);
    if (!systemPackage) return;
    void loadFiles(recipe.id, platform as Platform, systemPackage).then((loaded) => {
      if (current) setFiles(loaded);
    });
    return () => {
      current = false;
    };
  }, [recipe.id, platform, systemPackage]);

  return (
    <div className="recipe-code">
      {platforms.length > 1 && (
        <Choice label="Platform" value={platform} options={platforms} onChange={setPlatform} />
      )}
      {systemPackage ? (
        <Text as="span">
          Copy these files next to each other. The imports already point at{" "}
          <code>{systemPackage}</code>.
        </Text>
      ) : (
        <Text as="span">{system.name} has no React Native package yet.</Text>
      )}
      <span role="status" className="recipe-status">
        {copied && `${copied} is copied`}
      </span>
      {files.map((file) => (
        <section key={file.path} aria-label={file.name}>
          <div className="recipe-file">
            <Heading level={2}>{file.name}</Heading>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`Copy ${file.name}`}
              onClick={() =>
                void navigator.clipboard.writeText(file.code).then(() => setCopied(file.name))
              }
            >
              Copy
            </Button>
          </div>
          <pre tabIndex={0} aria-label={`Source of ${file.name}`}>
            <code>{file.code}</code>
          </pre>
        </section>
      ))}
    </div>
  );
}

const checkLabels: Record<string, string> = {
  types: "types with every matching system",
  render: "behavior",
  a11y: "automated accessibility rules",
  visual: "visual comparison",
  "ios-simulator": "iOS simulator",
  "android-emulator": "Android emulator",
  "ios-device": "iPhone",
  "android-device": "Android phone",
};

type Fact = [term: string, value: string];

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl>
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Details({ recipe }: { recipe: CatalogRecipe }) {
  const owner = recipeOwner(recipe.id);
  return (
    <div className="recipe-details">
      <Facts
        facts={[
          ["States", recipe.states.map((state) => stateLabels[state]).join(", ")],
          ...(owner ? ([["Owner", owner]] satisfies Fact[]) : []),
        ]}
      />
      {Object.entries(recipe.platforms).map(([platform, target]) => (
        <React.Fragment key={platform}>
          <Heading level={2}>{platformLabels[platform as Platform]}</Heading>
          <Facts
            facts={[
              ["Components", target.components.join(", ")],
              ["Icons", target.icons.map((name) => `${name}Icon`).join(", ") || "None"],
              ["Project components", target.additional?.join(", ") ?? "None"],
              [
                "Other packages",
                target.dependencies.map(({ name, range }) => `${name} ${range}`).join(", ") ||
                  "None",
              ],
              [
                "Checked",
                target.verified.map((check) => checkLabels[check]).join(", ") || "Not yet",
              ],
            ]}
          />
        </React.Fragment>
      ))}
      <Heading level={2}>Design systems</Heading>
      <dl>
        {recipe.compatibility.map((entry) => {
          const item = registeredSystems.find(({ manifest }) => manifest.package === entry.package);
          const missing = item ? missingParts(recipe, item) : [];
          return (
            <div key={entry.package}>
              <dt>{item?.name ?? entry.package}</dt>
              <dd>{missing.length === 0 ? "Works" : `Does not have ${missing.join(", ")}`}</dd>
            </div>
          );
        })}
      </dl>
      <Heading level={2}>Accessibility</Heading>
      <ul>
        {recipe.accessibility.map((promise) => (
          <li key={promise}>{promise}</li>
        ))}
      </ul>
    </div>
  );
}
