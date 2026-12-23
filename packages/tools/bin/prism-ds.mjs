#!/usr/bin/env node
/**
 * Published `prism-ds` executable.
 *
 * A thin launcher: all behavior lives in the package source so the same
 * implementation is testable and reusable. No postinstall, no network calls,
 * no package installation, and no access to the design-systems source
 * repository.
 */

import { runCli } from "../src/cli.mjs";

// `prism-ds recipes | head` closes the pipe early. That is not a failure, and a
// change that is already running must finish and keep its own exit code.
for (const stream of [process.stdout, process.stderr]) {
  stream.on("error", (error) => {
    if (error.code !== "EPIPE" && error.code !== "ERR_STREAM_DESTROYED") throw error;
  });
}

await runCli(process.argv.slice(2));
