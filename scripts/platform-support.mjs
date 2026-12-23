#!/usr/bin/env node
/**
 * The support table of every contract by platform, written from the shipped
 * manifests and the contract's own notes. Nobody edits the table by hand.
 *
 *   node scripts/platform-support.mjs [--write]
 *
 * Without `--write` it only reports whether `docs/v4/platforms.md` is current.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { createCatalog } from "../packages/contract/src/catalog/catalog.js";
import { NATIVE_PACKAGE_SUFFIX } from "../packages/contract/src/catalog/native-manifest.js";
import { parseComponentKit } from "../packages/contract/src/kit/manifest.js";
import { readJsonFile, repoRoot } from "./register-design-system.mjs";

export const SUPPORT_DOCUMENT = "docs/v4/platforms.md";

const VERIFICATION_LABELS = {
  types: "типы",
  render: "тесты поведения",
  "ios-simulator": "iOS Simulator",
  "android-emulator": "Android Emulator",
  "ios-device": "iPhone",
  "android-device": "Android-устройство",
};

const verified = (names) => names.map((name) => VERIFICATION_LABELS[name] ?? name).join(", ");
const cell = (text) => text.replaceAll("|", "\\|").replaceAll("\n", " ");
const row = (cells) => `| ${cells.map(cell).join(" | ")} |`;
const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");

export function loadCatalog(root = repoRoot()) {
  const { designSystems } = readJsonFile(join(root, "config", "design-systems.json"));
  const manifests = designSystems.flatMap(({ id }) =>
    [id, `${id}${NATIVE_PACKAGE_SUFFIX}`]
      .map((name) => join(root, "packages", name, "design-system.json"))
      .filter(existsSync)
      .map(readJsonFile),
  );
  const kits = [
    parseComponentKit(readJsonFile(join(root, "examples/habit-kit/prism.components.json"))),
  ];
  return createCatalog({ manifests, kits });
}

/** Names of the systems that ship a component on one platform. */
function systemsWith(component, platform, systems) {
  const present = new Set(
    component.availability
      .filter((entry) => entry.platform === platform)
      .map((entry) => entry.system),
  );
  const possible = systems.filter(({ packages }) => packages[platform]);
  if (possible.every(({ id }) => present.has(id))) return "все";
  const names = possible.filter(({ id }) => present.has(id)).map(({ name }) => name);
  return names.length > 0 ? names.join(", ") : "нет";
}

function nativeStatus({ native, availability }) {
  if (native.level === "none") return "нет по замыслу";
  const entries = availability.filter(({ platform }) => platform === "native");
  if (entries.length === 0) return native.level === "core" ? "не реализован" : "пока нет";
  return entries.map(({ declaration }) => verified(declaration.verified)).join("; ");
}

/** One row per component that a single system ships, joined over its platform packages. */
function listSystemRows(catalog) {
  const rows = new Map();
  for (const component of catalog.components.filter(({ origin }) => origin === "system")) {
    for (const { system, platform } of component.availability) {
      const key = `${system}#${component.name}`;
      const entry = rows.get(key) ?? { name: component.name, system, platforms: new Set() };
      entry.platforms.add(platform);
      rows.set(key, entry);
    }
  }
  const names = new Map(catalog.systems.map(({ id, name }) => [id, name]));
  return [...rows.values()].map(({ name, system, platforms }) => [
    `\`${name}\``,
    names.get(system),
    platforms.has("web") ? "есть" : "нет",
    platforms.has("native") ? "есть" : "пока нет",
  ]);
}

export function renderSupport(catalog) {
  const contract = catalog.components.filter(({ origin }) => origin === "contract");
  const additional = catalog.components.filter(({ origin }) => origin === "kit");
  const nativeReady = contract.filter(({ availability }) =>
    availability.some(({ platform }) => platform === "native"),
  );
  const nativePackages = catalog.systems.flatMap(({ packages }) => packages.native ?? []);
  return `<!-- Создано \`pnpm ds:platforms --write\`. Не редактируйте вручную. -->

# Поддержка компонентов по платформам

Таблица собрана из манифестов пакетов и из \`@prism-system/contract\`. На native сейчас
работают ${nativeReady.length} из ${contract.length} контрактов; пакеты: ${nativePackages.map((entry) => `\`${entry.package}\``).join(", ")}.

Колонка native показывает, где компонент действительно запускали. «Тесты поведения» — это
JavaScript React Native без экрана. Симулятор и эмулятор описаны в [quality.md](quality.md).
Физические телефоны, VoiceOver и TalkBack на слух никто не проверял, поэтому их здесь нет.

Полный прогон в iOS Simulator был на коммите \`e55e79e\`. На \`2825039\`, уже с новым кодом цвета в
\`Checkbox\`, \`RadioGroup\` и \`Switch\`, прошли 17 из 18 сценариев: в одном тест не закрыл уведомление
кнопкой «Undo». Та же кнопка в другом сценарии этого прогона сработала.

${table(
  ["Контракт", "Веб", "Native", "Отличие на native"],
  contract.map((component) => [
    `\`${component.name}\``,
    `${component.web === "required" ? "обязателен" : "по желанию"}; ${systemsWith(component, "web", catalog.systems)}`,
    nativeStatus(component),
    component.native.note ?? "как в вебе",
  ]),
)}

## Дополнительные компоненты систем

Их поставляет одна система сверх общего контракта.

${table(["Компонент", "Система", "Веб", "Native"], listSystemRows(catalog))}

## Компоненты проектов

${table(
  ["Компонент", "Владелец", "Веб", "Native"],
  additional.map(({ name, owner, component }) => [
    `\`${name}\``,
    `\`${owner}\``,
    component.platforms.web ? verified(component.platforms.web.verified) : "нет",
    component.platforms.native ? verified(component.platforms.native.verified) : "нет",
  ]),
)}
`;
}

/** Formatted exactly as `pnpm format` would leave it, so the check can compare text. */
export async function buildSupportDocument(root = repoRoot()) {
  const prettier = await import("prettier");
  const path = join(root, SUPPORT_DOCUMENT);
  const options = await prettier.resolveConfig(path);
  return prettier.format(renderSupport(loadCatalog(root)), { ...options, filepath: path });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = join(repoRoot(), SUPPORT_DOCUMENT);
  const expected = await buildSupportDocument();
  if (process.argv.includes("--write")) {
    writeFileSync(path, expected);
    process.stdout.write(`Wrote ${SUPPORT_DOCUMENT}.\n`);
  } else if (!existsSync(path) || readFileSync(path, "utf8") !== expected) {
    process.stderr.write(`${SUPPORT_DOCUMENT} is stale; run pnpm ds:platforms --write.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`${SUPPORT_DOCUMENT} is current.\n`);
  }
}
