import AxeBuilder from "@axe-core/playwright";
import knownIssues from "./known-issues.json" with { type: "json" };
import { expect, openHarness, OVERLAYS, systems, test } from "./harness";

/**
 * axe over every component, state, and theme, with overlays both closed and
 * open. axe finds a part of WCAG failures; a pass is not a conformance claim.
 *
 * `known-issues.json` lists accepted failures with a reason. The list only
 * shrinks: an entry that no longer reproduces fails the test until removed.
 */
type KnownIssue = {
  system: string;
  component: string;
  theme: "light" | "dark";
  rule: string;
  reason: string;
};

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const system of systems) {
  for (const theme of ["light", "dark"] as const) {
    test.describe(`${system.id} ${theme}`, () => {
      for (const component of system.components) {
        test(component, async ({ page }) => {
          const root = await openHarness(page, system, component, { theme });
          const found = new Map<string, string>();
          const scan = async (state: "closed" | "open") => {
            const builder = new AxeBuilder({ page }).withTags(TAGS);
            // A modal layer hides the page behind it and traps focus itself. axe
            // cannot see the trap; behavior.spec.ts presses Tab to prove it.
            if (state === "open") builder.disableRules(["aria-hidden-focus"]);
            const { violations } = await builder.analyze();
            for (const violation of violations) {
              const nodes = violation.nodes.map(
                (node) => `${node.target.join(" ")}: ${node.any[0]?.message ?? violation.help}`,
              );
              found.set(violation.id, `[${state}] ${violation.id}\n  ${nodes.join("\n  ")}`);
            }
          };

          await scan("closed");
          const overlay = OVERLAYS[component];
          if (overlay) {
            await overlay.open(root);
            await expect(page.getByRole(overlay.role as "dialog").first()).toBeVisible();
            await page.evaluate(() =>
              Promise.all(document.getAnimations().map((item) => item.finished.catch(() => null))),
            );
            await scan("open");
          }

          const known = (knownIssues as KnownIssue[]).filter(
            (issue) =>
              issue.system === system.id && issue.component === component && issue.theme === theme,
          );
          const rules = new Set(known.map((issue) => issue.rule));
          const fresh = [...found].filter(([rule]) => !rules.has(rule)).map(([, text]) => text);
          expect(fresh, "new accessibility violations").toEqual([]);
          expect(
            [...rules].filter((rule) => !found.has(rule)),
            "fixed issues must leave known-issues.json",
          ).toEqual([]);
        });
      }
    });
  }
}
