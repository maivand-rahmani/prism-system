#!/usr/bin/env node
/**
 * Print every screenshot as a small JPEG in base64, for a reviewer who can read
 * the job log but not download its artifacts.
 *
 *   node quality/native/print-shots.mjs <ios|android>
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ROOT } from "../lib/packed.mjs";

const WIDTH = 420;
const LINE = 4000;
const directory = join(ROOT, "quality", "report", `native-${process.argv[2]}`);
const shots = existsSync(directory)
  ? readdirSync(directory).filter((file) => file.endsWith(".png"))
  : [];

for (const file of shots.sort()) {
  const source = join(directory, file);
  const small = join(tmpdir(), file.replace(".png", ".jpg"));
  const { status } =
    process.platform === "darwin"
      ? spawnSync("sips", [
          ...["--resampleWidth", String(WIDTH), "-s", "format", "jpeg"],
          ...["-s", "formatOptions", "55", source, "--out", small],
        ])
      : spawnSync("convert", [source, "-resize", `${WIDTH}x`, "-quality", "55", small]);
  if (status !== 0) {
    process.stdout.write(`Could not shrink ${file}\n`);
    continue;
  }
  const data = readFileSync(small).toString("base64");
  process.stdout.write(`::group::shot ${file}\n`);
  for (let at = 0; at < data.length; at += LINE) {
    process.stdout.write(`${data.slice(at, at + LINE)}\n`);
  }
  process.stdout.write("::endgroup::\n");
}
