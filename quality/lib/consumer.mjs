/** Shared plumbing of the clean consumer checks (Next.js, Expo). */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { runCommand } from "../../scripts/check-custom-components.mjs";
import { ROOT } from "./packed.mjs";

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/** Write a file, creating its directory. Objects are written as JSON. */
export function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content, null, 2));
}

/** Collects named checks; one failure never hides the next. */
export function createReport(title, fileName) {
  const results = [];
  return {
    async check(name, run) {
      try {
        await run();
        results.push(`- PASS ${name}`);
      } catch (error) {
        results.push(`- FAIL ${name}\n\n${error.message}\n`);
        process.exitCode = 1;
      }
    },
    /** A limit the reader must not mistake for a pass. */
    notChecked(text) {
      results.push(`- NOT CHECKED ${text}`);
    },
    finish() {
      const text = `# ${title}\n\n${results.join("\n")}\n`;
      write(join(ROOT, "quality", "report", fileName), text);
      process.stdout.write(text);
    },
  };
}

/** One script-free install with exact versions, isolated from the workspace. */
export function npmInstall(directory) {
  return runCommand(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"],
    { cwd: directory, timeout: 300_000 },
  );
}

/** Fail a check with the output of a command that did not succeed. */
export function assertSucceeded(result) {
  assert(result.status === 0, `${result.stdout ?? ""}\n${result.stderr ?? ""}`.trim());
}
