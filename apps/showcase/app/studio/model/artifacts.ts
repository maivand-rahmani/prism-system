/** What an export contains: the canonical source, and what the generators make of it. */
import {
  TOKENS_SOURCE_FILENAME,
  buildTokenArtifactFiles,
  convertTokensToNative,
  renderNativeTokensTypeScript,
  resolveTokenSource,
} from "@prism-system/contract/tokens";
import { serializeDocument, type TokenDocument } from "./document";

export type ArtifactTarget = {
  id: string;
  name: string;
  isNew: boolean;
  packageName: string;
  packagePath: string;
  uiClass: string;
  tokensExport: string;
  native: { package: string; tokensExport: string } | null;
};

export type Artifact = { id: string; label: string; path: string; content: string };

/** `addNative`: the user wants the React Native package that the system does not have yet. */
export type ExportOptions = { addNative?: boolean };

export function buildArtifacts(
  document: TokenDocument,
  target: ArtifactTarget,
  { addNative = false }: ExportOptions = {},
): Artifact[] {
  const resolvedTokens = resolveTokenSource(document);
  const { uiClass, tokensExport, packagePath, native } = target;
  const labels: Record<string, string> = {
    typescript: "TypeScript",
    css: "CSS",
    tailwind: "Tailwind",
  };
  const web = buildTokenArtifactFiles({ tokensExport, uiClass, resolvedTokens }).map((file) => ({
    id: file.key,
    label: labels[file.key] ?? file.key,
    path: `${packagePath}/${file.relativePath}`,
    content: file.content,
  }));
  const { tokens: nativeTokens } = convertTokensToNative(resolvedTokens);
  return [
    {
      id: "source",
      label: "Token source",
      path: `${packagePath}/${TOKENS_SOURCE_FILENAME}`,
      content: serializeDocument(document),
    },
    ...web,
    ...(nativeTokens
      ? [
          {
            id: "native",
            label: "React Native",
            path:
              native || addNative
                ? `${packagePath}-native/src/tokens/index.ts`
                : "No native package yet: this is what one would contain",
            content: renderNativeTokensTypeScript({
              tokensExport: native?.tokensExport ?? tokensExport.replace(/Tokens$/, "NativeTokens"),
              nativeTokens,
              sourcePackage: target.packageName,
            }),
          },
        ]
      : []),
  ];
}

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

/** The maintainer commands that turn the exported file into a package. */
export function exportCommands(
  target: ArtifactTarget,
  { addNative = false }: ExportOptions = {},
): string[] {
  if (target.isNew) {
    const platforms = addNative ? "--platforms web,native " : "";
    return [
      `pnpm ds:create ${target.id} --name ${quote(target.name)} ${platforms}--tokens ~/Downloads/${target.id}.tokens.source.json`,
      "pnpm install",
      `pnpm --filter ${target.packageName} build`,
      `pnpm ds:check ${target.id}`,
    ];
  }
  return [
    `cp ~/Downloads/${target.id}.tokens.source.json ${target.packagePath}/${TOKENS_SOURCE_FILENAME}`,
    `pnpm ds:manifest ${target.id} --write`,
    ...(addNative && !target.native
      ? [`pnpm ds:create ${target.id} --platforms native`, "pnpm install"]
      : []),
    `pnpm --filter ${target.packageName} build`,
    `pnpm ds:check ${target.id}`,
  ];
}
