/* eslint-disable @typescript-eslint/no-require-imports -- Metro reads this file as CommonJS. */
/**
 * Chooses the design system on show. The screens import `prism:system`, and
 * `PRISM_SYSTEM=<id>` names the system; without it the gallery shows System PLR.
 */
const { getDefaultConfig } = require("expo/metro-config");

const { dependencies } = require("./package.json");

const PLACEHOLDER = "prism:system";
const id = process.env.PRISM_SYSTEM || "system-plr";
const systemPackage = `@prism-system/ui-${id}-native`;

if (!(systemPackage in dependencies)) {
  const known = Object.keys(dependencies)
    .map((name) => /^@prism-system\/ui-(.+)-native$/.exec(name)?.[1])
    .filter(Boolean);
  throw new Error(
    `PRISM_SYSTEM="${id}" has no React Native package here. Available: ${known.join(", ")}.`,
  );
}

const config = getDefaultConfig(__dirname);
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const isSystem = moduleName === PLACEHOLDER || moduleName.startsWith(`${PLACEHOLDER}/`);
  const name = isSystem ? systemPackage + moduleName.slice(PLACEHOLDER.length) : moduleName;
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
