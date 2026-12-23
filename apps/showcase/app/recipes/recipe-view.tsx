"use client";

import * as React from "react";
import type { CatalogRecipe } from "@prism-system/contract/catalog";
import type { RecipeFile } from "@prism-system/recipes";
import { registeredSystems, type RegisteredSystem } from "../registry";
import { withParts, type ThemeMode } from "../showcase-ui/system-theme";
import { getRecipe, loadFiles, missingParts, recipeOwner } from "./recipe-library";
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
const stateLabels: Record<string, string> = {
  default: "Default",
  loading: "Loading",
  empty: "Empty",
  error: "Error",
  success: "Success",
};
const valuesOf = (options: { value: string }[]) => options.map(({ value }) => value);

export function RecipeView({ id }: { id: string }) {
  const recipe = getRecipe(id);
  if (!recipe) return null;
  return (
    <RecipeShell>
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
  const { Heading, Text } = system.components;
  const Tabs = withParts(system.components.Tabs, "List", "Trigger", "Content");
  const missing = missingParts(recipe, system);
  return (
    <main className="recipe-page">
      <Heading level={1}>{recipe.title}</Heading>
      <Text as="span">{recipe.summary}</Text>
      <Tabs defaultValue="preview">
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
          <Details recipe={recipe} system={system} />
        </Tabs.Content>
      </Tabs>
    </main>
  );
}

function Choice({
  system,
  label,
  value,
  options,
  onChange,
}: {
  system: RegisteredSystem;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = React.useId();
  const Select = withParts(system.components.Select, "Trigger", "Value", "Content", "Item");
  return (
    <div className="recipe-choice">
      <span id={id}>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <Select.Trigger aria-labelledby={id}>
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
          <Choice
            system={system}
            label="State"
            value={state}
            options={states}
            onChange={setState}
          />
        )}
        <Choice system={system} label="Width" value={width} options={widths} onChange={setWidth} />
        <Choice
          system={system}
          label="Language"
          value={locale}
          options={locales}
          onChange={setLocale}
        />
        <system.components.Link href={address} target="_blank">
          Open on its own page
        </system.components.Link>
      </div>
      {/* A frame gives the recipe a real viewport, so its own media queries answer. */}
      <iframe
        className="recipe-frame"
        title={`${recipe.title}, live example`}
        src={address}
        style={{ width: widths.find(({ value }) => value === width)?.width }}
      />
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
  const Alert = withParts(system.components.Alert ?? "div", "Title", "Description");
  const ready = registeredSystems.filter((item) => missingParts(recipe, item).length === 0);
  return (
    <Alert variant="warning">
      <Alert.Title>{system.name} cannot show this recipe</Alert.Title>
      <Alert.Description>
        It does not have {missing.join(", ")}. The recipe works with{" "}
        {ready.map(({ name }) => name).join(", ")}.
      </Alert.Description>
    </Alert>
  );
}

function Code({ recipe, system }: { recipe: CatalogRecipe; system: RegisteredSystem }) {
  const { Button, Heading, Text } = system.components;
  const [files, setFiles] = React.useState<RecipeFile[]>([]);
  const [copied, setCopied] = React.useState<string | null>(null);

  React.useEffect(() => {
    let current = true;
    setCopied(null);
    void loadFiles(recipe.id, system).then((loaded) => {
      if (current) setFiles(loaded);
    });
    return () => {
      current = false;
    };
  }, [recipe.id, system]);

  return (
    <div className="recipe-code">
      <Text as="span">
        Copy these files next to each other. The imports already point at{" "}
        <code>{system.manifest.package}</code>.
      </Text>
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
  render: "behavior in a real browser",
  a11y: "automated accessibility rules",
  visual: "visual comparison",
  "ios-simulator": "iOS simulator",
  "android-emulator": "Android emulator",
  "ios-device": "iPhone",
  "android-device": "Android phone",
};

function Details({ recipe, system }: { recipe: CatalogRecipe; system: RegisteredSystem }) {
  const { Heading } = system.components;
  const target = recipe.platforms.web;
  const owner = recipeOwner(recipe.id);
  const facts: [term: string, value: string][] = [
    ["Components", target?.components.join(", ") ?? ""],
    ["Icons", target?.icons.map((name) => `${name}Icon`).join(", ") || "None"],
    ["Project components", target?.additional?.join(", ") ?? "None"],
    [
      "Other packages",
      target?.dependencies.map(({ name, range }) => `${name} ${range}`).join(", ") || "None",
    ],
    ["States", recipe.states.map((state) => stateLabels[state]).join(", ")],
    ["Platforms", Object.keys(recipe.platforms).join(", ")],
    ["Checked", target?.verified.map((check) => checkLabels[check]).join(", ") || "Not yet"],
    ...(owner ? ([["Owner", owner]] satisfies [string, string][]) : []),
  ];
  return (
    <div className="recipe-details">
      <dl>
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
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
