/**
 * The machine contract of `prism-ds`: one JSON object on stdout for every
 * command and every failure, a stable outcome code with its exit code, and a
 * next step a person or an agent can act on.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { COMMANDS } from "../src/command-catalog.mjs";
import { EXIT_CODES, describeOutcome, outcomeCodeOf, quoteArgument } from "../src/outcome.mjs";
import { closestMatches, didYouMean } from "../src/suggest.mjs";
import {
  SYSTEM_A,
  createConsumer,
  fakeNpm,
  runBin,
  snapshot,
  startRegistry,
  temporaryDirectory,
} from "./consumer-fixture.mjs";

const UNREACHABLE = "http://127.0.0.1:1";
const onWindows = process.platform === "win32";

/** Parse stdout as exactly one JSON object and check it against the exit code. */
function outcomeOf(result) {
  const report = JSON.parse(result.stdout);
  assert.equal(report.outcome.exitCode, result.exitCode);
  assert.equal(EXIT_CODES[report.outcome.code], result.exitCode);
  return report;
}

/* -------------------------------------------------------------------------- */
/* usage errors                                                               */
/* -------------------------------------------------------------------------- */

test("every command answers a wrong option with a usage outcome in JSON", async () => {
  const names = Object.keys(COMMANDS);
  const results = await Promise.all(
    names.map((name) => runBin([...name.split(" "), "--jsn", "--json"])),
  );
  results.forEach((result, index) => {
    const report = outcomeOf(result);
    assert.equal(report.ok, false, names[index]);
    assert.equal(report.outcome.code, "usage", names[index]);
    assert.match(result.stderr, /Unknown option: --jsn\. Did you mean "--json"\?/);
    assert.equal(report.outcome.nextSteps[0].command, `prism-ds ${names[index]} --help`);
  });
});

test("every project command names the missing --cwd and how to pass it", async () => {
  const names = Object.keys(COMMANDS).filter(
    (name) => COMMANDS[name].values.includes("cwd") && name !== "self-update",
  );
  const results = await Promise.all(names.map((name) => runBin([...name.split(" "), "--json"])));
  results.forEach((result, index) => {
    const report = outcomeOf(result);
    assert.equal(result.exitCode, 2, names[index]);
    assert.match(report.outcome.message, /requires an explicit --cwd/);
    assert.equal(report.outcome.nextSteps[0].command, `prism-ds ${names[index]} --cwd .`);
  });
});

test("a short flag is an unknown option, never a package name", async (t) => {
  const root = createConsumer(t);
  const before = snapshot(root);
  const result = await runBin(["connect", "-y", "--cwd", root]);
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /Unknown option: -y/);
  assert.deepEqual(snapshot(root), before);
});

test("unknown commands, components, icons, and groups suggest the closest name", async (t) => {
  const root = createConsumer(t);
  const [command, component, icon, group] = await Promise.all([
    runBin(["comonents"]),
    runBin(["components", "Buton", "--cwd", root, "--json"]),
    runBin(["icons", "Serch", "--cwd", root, "--json"]),
    runBin(["tokens", "spacin", "--cwd", root, "--json"]),
  ]);
  assert.equal(command.exitCode, 2);
  assert.match(command.stderr, /Did you mean "components"\?/);
  assert.match(outcomeOf(component).outcome.message, /Did you mean "Button"\?/);
  assert.match(outcomeOf(icon).outcome.message, /Did you mean "Search"\?/);
  assert.match(outcomeOf(group).outcome.message, /Did you mean "spacing"\?/);
  assert.equal(component.exitCode, 1);
});

test("suggestions stay silent when nothing is close", () => {
  assert.equal(didYouMean("frobnicate", ["search", "info", "use"]), "");
  assert.deepEqual(closestMatches("", ["search"]), []);
  assert.deepEqual(closestMatches("dropdown", ["Button", "DropdownMenu"]), ["DropdownMenu"]);
});

/* -------------------------------------------------------------------------- */
/* read-only commands                                                         */
/* -------------------------------------------------------------------------- */

test("connect, doctor, and check-usage have the same JSON contract as the rest", async (t) => {
  const root = createConsumer(t, { connected: true });
  const before = snapshot(root);
  const [connect, doctor, usage] = await Promise.all([
    runBin(["connect", "--cwd", root, "--check", "--json"]),
    runBin(["doctor", "--cwd", root, "--json"]),
    runBin(["check-usage", "--cwd", root, "--json"]),
  ]);
  const contract = outcomeOf(connect);
  assert.equal(contract.changed, true);
  assert.equal(contract.outcome.code, "failed");
  assert.equal(contract.outcome.nextSteps[0].command, `prism-ds connect --cwd ${root}`);
  assert.equal(outcomeOf(doctor).outcome.code, "ok");
  assert.deepEqual(outcomeOf(usage).findings, []);
  assert.deepEqual(snapshot(root), before);
});

test("a project without a design system reports one cause and how to start", async (t) => {
  const root = createConsumer(t, { declared: false, installed: false });
  const [check, components, recover] = await Promise.all([
    runBin(["check", "--cwd", root, "--json"]),
    runBin(["components", "--cwd", root, "--json"]),
    runBin(["recover", "--cwd", root, "--json"]),
  ]);
  const report = outcomeOf(check);
  assert.deepEqual(
    report.checks.filter((entry) => entry.status === "failed").map((entry) => entry.id),
    ["config", "doctor"],
    "checks that need the package are not_checked, not repeated failures",
  );
  for (const result of [report, outcomeOf(components), outcomeOf(recover)]) {
    assert.equal(result.errorCode, "no-design-system");
    assert.equal(result.outcome.nextSteps[0].command, "prism-ds search");
  }
});

test("a declared but missing package points at installing dependencies", async (t) => {
  const root = createConsumer(t, { installed: false });
  const report = outcomeOf(await runBin(["check", "--cwd", root, "--json"]));
  assert.equal(report.errorCode, "not-installed");
  assert.match(report.outcome.nextSteps[0].label, /Install the project dependencies/);
});

test("catalog search and availability filters combine and keep totals", async (t) => {
  const manifest = structuredClone(SYSTEM_A);
  delete manifest.components.TagGroup;
  const root = createConsumer(t, { manifest });
  const [all, available, tokens, none] = await Promise.all([
    runBin(["components", "--cwd", root, "--search", "group", "--json"]),
    runBin(["components", "--cwd", root, "--search", "group", "--available", "--json"]),
    runBin(["tokens", "--cwd", root, "--search", "radius md", "--json"]),
    runBin(["components", "--cwd", root, "--search", "zzz", "--json"]),
  ]);
  const names = (result) => outcomeOf(result).components.map((entry) => entry.name);
  assert.ok(names(all).includes("TagGroup"));
  assert.ok(!names(available).includes("TagGroup"));
  assert.ok(names(available).includes("RadioGroup"));
  const tokenReport = outcomeOf(tokens);
  assert.ok(tokenReport.filter.matched > 0);
  assert.ok(tokenReport.groups.every((group) => group.group === "radius"));
  assert.equal(outcomeOf(none).filter.matched, 0);
  assert.equal(outcomeOf(none).counts.required, 29);
});

test("one requested component prints only that component, in any letter case", async (t) => {
  const root = createConsumer(t);
  const result = await runBin(["components", "button", "--cwd", root]);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /Requested Button: required, available/);
  assert.match(result.stdout, /import \{ Button \} from "@prism-system\/ui-system-a";/);
  assert.doesNotMatch(result.stdout, /Textarea/);
});

test("help --json describes every command with what it may write", async () => {
  const report = JSON.parse((await runBin(["help", "--json"])).stdout);
  assert.deepEqual(report.exitCodes, EXIT_CODES);
  const byName = new Map(report.commands.map((entry) => [entry.name, entry]));
  assert.deepEqual([...byName.keys()], Object.keys(COMMANDS));
  assert.equal(byName.get("check").readOnly, true);
  assert.equal(byName.get("remove").confirmation, "yes-flag");
  assert.ok(byName.get("switch").writes.includes("reviewed-imports"));
  const topic = await runBin(["help", "connect"]);
  assert.match(topic.stdout, /Usage: prism-ds connect/);
});

/* -------------------------------------------------------------------------- */
/* registry and package manager                                               */
/* -------------------------------------------------------------------------- */

test("an unreachable registry is retryable; a missing version is not", async (t) => {
  const root = createConsumer(t, { declared: false, installed: false });
  const registry = await startRegistry(t);
  const [search, install, version] = await Promise.all([
    runBin(["search", "--registry", UNREACHABLE, "--json"]),
    runBin(["install", "system-a", "--cwd", root, "--registry", UNREACHABLE, "--json"]),
    runBin(["install", "system-a", "99.0.0", "--cwd", root, "--registry", registry, "--json"]),
  ]);
  assert.equal(outcomeOf(search).outcome.code, "unavailable");
  assert.equal(outcomeOf(install).outcome.code, "unavailable");
  assert.equal(outcomeOf(version).outcome.code, "failed");
  assert.equal(outcomeOf(version).outcome.nextSteps[0].command, "prism-ds search");
});

test("package-manager output never mixes with --json", { skip: onWindows }, async (t) => {
  const root = createConsumer(t);
  const registry = await startRegistry(t);
  const env = fakeNpm(t, 'console.log("added 1 package"); console.error("npm warn noise");');
  const args = ["install", "system-a", "--cwd", root, "--registry", registry];

  const json = await runBin([...args, "--json"], { env });
  assert.equal(outcomeOf(json).outcome.code, "ok");
  assert.doesNotMatch(json.stdout, /added 1 package/);

  const human = await runBin(args, { env });
  assert.match(human.stdout, /added 1 package/, "a person still sees install progress");
});

test(
  "a failed package manager is a partial change that says so",
  { skip: onWindows },
  async (t) => {
    const root = createConsumer(t, { declared: false, installed: false });
    const registry = await startRegistry(t);
    const env = fakeNpm(t, 'console.error("npm error code ERESOLVE"); process.exit(7);');
    const args = ["use", "system-a", "--no-skills", "--cwd", root, "--registry", registry];

    const report = outcomeOf(await runBin([...args, "--json"], { env }));
    assert.equal(report.outcome.code, "partial");
    assert.match(report.failures.join("\n"), /npm exited with code 7\.[\s\S]*ERESOLVE/);
    assert.equal(report.outcome.nextSteps[0].command, `prism-ds recover --cwd ${root}`);

    const human = await runBin(args, { env });
    assert.equal(human.exitCode, 5);
    assert.match(human.stdout, /may have changed\. Nothing was rolled back/);
    assert.doesNotMatch(human.stdout, /no consumer dependencies were changed/);
  },
);

/* -------------------------------------------------------------------------- */
/* preview, diff, confirmation                                                */
/* -------------------------------------------------------------------------- */

test("--diff shows the exact change of a dry run, then applying it matches", async (t) => {
  const root = createConsumer(t, { css: "body { margin: 0; }\n" });
  const before = snapshot(root);
  const css = ["--css", "src/app.css"];

  const connect = await runBin(["connect", "--cwd", root, "--dry-run", "--diff", "--json"]);
  const plan = outcomeOf(connect);
  assert.equal(plan.outcome.code, "ok");
  assert.deepEqual(
    plan.diffs.map((entry) => entry.kind),
    ["package-json", "root-agents"],
  );
  assert.match(plan.diffs[0].diff, /^\+ {2}"designSystem": \{$/m);
  assert.match(plan.diffs[1].diff, /^--- \/dev\/null$/m);
  assert.deepEqual(snapshot(root), before, "a preview writes nothing");

  await runBin(["connect", "--cwd", root]);
  const tailwind = await runBin(["setup-tailwind", "--cwd", root, ...css, "--dry-run", "--diff"]);
  assert.match(tailwind.stdout, /^\+@import "tailwindcss";$/m);
  assert.match(tailwind.stdout, /^ body \{ margin: 0; \}$/m);

  const check = await runBin(["setup-tailwind", "--cwd", root, ...css, "--check"]);
  assert.equal(check.exitCode, 1);
  assert.match(check.stdout, new RegExp(`setup-tailwind --cwd ${root} --css src/app\\.css`));

  const again = await runBin(["connect", "--cwd", root, "--dry-run", "--diff"]);
  assert.match(again.stdout, /No file content would change\./);
});

test("a repair asks for confirmation with the exact command that applies it", async (t) => {
  const root = createConsumer(t);
  const before = snapshot(root);
  const diagnosis = outcomeOf(await runBin(["recover", "--cwd", root, "--json"]));
  assert.match(diagnosis.outcome.nextSteps[0].command, /--action connect --dry-run$/);

  const preview = await runBin(["recover", "--cwd", root, "--action", "connect", "--json"]);
  const report = outcomeOf(preview);
  assert.equal(report.outcome.code, "confirmation-required");
  assert.deepEqual(snapshot(root), before);

  const [, ...args] = report.outcome.nextSteps[0].command.split(" ");
  const applied = outcomeOf(await runBin(args));
  assert.equal(applied.repaired, true);
  assert.equal(outcomeOf(await runBin(["check", "--cwd", root, "--json"])).ok, true);
});

test("a reader that closes the pipe early does not crash the command", { skip: onWindows }, () => {
  const bin = fileURLToPath(new URL("../bin/prism-ds.mjs", import.meta.url));
  const script = '"$1" "$2" help --json | head -c 1 >/dev/null; echo "${PIPESTATUS[0]}"';
  const result = spawnSync("bash", ["-c", script, "bash", process.execPath, bin], {
    encoding: "utf8",
  });
  assert.equal(result.stderr, "");
  assert.equal(result.stdout, "0\n");
});

test("suggested commands stay copyable for paths with spaces", async (t) => {
  assert.equal(quoteArgument("/tmp/it's here"), "'/tmp/it'\\''s here'");
  const parent = temporaryDirectory(t, "prism cli ");
  const result = await runBin(["check", "--cwd", parent, "--json"]);
  assert.match(outcomeOf(result).outcome.nextSteps[1].command, /--cwd '.*prism cli .*'$/);
});

test("outcome codes separate untouched, confirmable, and started changes", () => {
  assert.equal(outcomeCodeOf({ ok: false, boundary: "consent" }), "confirmation-required");
  assert.equal(outcomeCodeOf({ ok: false, boundary: "precondition", reason: "drift" }), "failed");
  assert.equal(
    outcomeCodeOf({ ok: false, boundary: "precondition", reason: "drift-after-install" }),
    "partial",
  );
  assert.equal(
    outcomeCodeOf({ ok: false, boundary: "connect", install: { ok: true } }),
    "partial",
    "an installed package with a failed connect is a started change",
  );
  assert.equal(outcomeCodeOf(null), "failed");
  assert.deepEqual(describeOutcome({ command: "check", result: { ok: true } }).nextSteps, []);
});
