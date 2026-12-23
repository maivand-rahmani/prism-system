/** The sky's arithmetic: which light is up, where it stands, and which sky it is. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

async function load(file) {
  const source = readFileSync(new URL(`./src/custom/product/${file}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript,${encodeURIComponent(outputText)}`);
}

const sky = await load("sky.ts");
const { ACCENTS, accentFor } = await load("shared.ts");
const hours = { sunrise: 420, sunset: 1140 };

test("the sun rises in the east, peaks at noon, and the moon takes over", () => {
  assert.deepEqual(
    [421, 780, 1139].map((minutes) => sky.getSkyPosition(minutes, hours).body),
    ["sun", "sun", "sun"],
  );
  const noon = sky.getSkyPosition(780, hours);
  assert.equal(noon.progress, 0.5);
  assert.equal(noon.altitude, 1);
  assert.equal(sky.getSkyPosition(60, hours).body, "moon");
  assert.equal(sky.getSkyPosition(60, hours).progress, 0.5);
});

test("a whole day passes through every sky in order", () => {
  const phases = [];
  for (let minutes = 0; minutes < 1440; minutes += 5) {
    const position = sky.getSkyPosition(minutes, hours);
    if (phases.at(-1) !== position.phase) phases.push(position.phase);
    assert.ok(position.progress > -0.03 && position.progress < 1.03, `progress at ${minutes}`);
  }
  assert.deepEqual(phases, ["night", "dawn", "day", "golden", "dusk", "night"]);
});

test("the clock of the account's time zone is used, and a broken zone does not throw", () => {
  const date = new Date("2026-12-23T12:30:00Z");
  assert.equal(sky.minutesInTimeZone(date, "UTC"), 750);
  assert.equal(sky.minutesInTimeZone(date, "Asia/Kabul"), 750 + 270);
  assert.equal(typeof sky.minutesInTimeZone(date, "Not/AZone"), "number");
});

test("days are longer in June than in December", () => {
  const length = ({ sunrise, sunset }) => sunset - sunrise;
  const june = length(sky.estimateSkyHours(new Date("2026-06-21T12:00:00Z")));
  const december = length(sky.estimateSkyHours(new Date("2026-12-21T12:00:00Z")));
  assert.ok(june > 14 * 60 && december < 10 * 60);
});

test("the moon phase matches known new and full moons", () => {
  const distance = (value, target) =>
    Math.min(Math.abs(value - target), 1 - Math.abs(value - target));
  assert.ok(distance(sky.getMoonPhase(new Date("2025-01-29T12:36:00Z")), 0) < 0.03);
  assert.ok(distance(sky.getMoonPhase(new Date("2025-01-13T22:27:00Z")), 0.5) < 0.03);
});

test("a key always gets the same accent, and never the neutral one", () => {
  for (const key of ["work", "Чтение", "مطالعه", ""]) {
    assert.equal(accentFor(key), accentFor(key));
    assert.ok(ACCENTS.includes(accentFor(key)));
    assert.notEqual(accentFor(key), "slate");
  }
});
