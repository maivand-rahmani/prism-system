#!/usr/bin/env node
/**
 * Print every screenshot as a small JPEG in base64, and the named elements of each
 * failed check, for a reviewer who can read the job log but not download its artifacts.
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
const files = existsSync(directory) ? readdirSync(directory).sort() : [];
const shots = files.filter((file) => file.endsWith(".png"));

for (const file of files.filter((name) => name.endsWith(".xml"))) {
  process.stdout.write(`::group::tree ${file}\n`);
  for (const [tag] of readFileSync(join(directory, file), "utf8").matchAll(/<[A-Za-z][^>]*>/g)) {
    const read = (name) => new RegExp(` ${name}="([^"]+)"`).exec(tag)?.[1];
    const names = ["resource-id", "name", "text", "content-desc", "label", "value"].map(read);
    if (!names.some(Boolean)) continue;
    const box = read("bounds") ?? ["x", "y", "width", "height"].map(read).join(" ");
    const kind = /^<[\w.]+/.exec(tag)[0].split(".").at(-1).replace("<", "");
    const flags = ["checked", "selected", "enabled", "visible"].map((name) => read(name) ?? "-");
    process.stdout.write(
      `${kind} | ${names.map((x) => x ?? "").join(" | ")} | ${box} | ${flags}\n`,
    );
  }
  process.stdout.write("::endgroup::\n");
}

for (const file of shots) {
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
