/**
 * Names `pnpm ds:create <id>` derives for a new package, so Studio can show the
 * files a draft will become. A test compares them with the generator's own.
 */
import { TOKEN_NAMESPACE_PATTERN } from "@prism-system/contract/tokens";

const words = (id: string) => id.split("-").filter(Boolean);
const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export const idFromName = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function newSystemNames(id: string) {
  const [first = "", ...rest] = words(id);
  const slug = id.startsWith("system-") ? id.slice("system-".length) : id;
  return {
    packageName: `@prism-system/ui-${id}`,
    packagePath: `packages/${id}`,
    uiClass: `maivand-${slug}-ui`,
    tokensExport: `${first}${rest.map(capitalize).join("")}Tokens`,
  };
}

export function idProblem(id: string, taken: readonly string[]): string | null {
  if (!TOKEN_NAMESPACE_PATTERN.test(id)) {
    return "Use lowercase letters, numbers, and single hyphens, starting with a letter.";
  }
  return taken.includes(id) ? "This id is already used. Choose another one." : null;
}
