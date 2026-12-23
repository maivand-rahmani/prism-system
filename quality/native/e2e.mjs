#!/usr/bin/env node
/**
 * Behavior of the native gallery on a running simulator or emulator.
 *
 *   node quality/native/e2e.mjs <ios|android> <path to .app or .apk>
 *
 * Needs an Appium server on port 4723 and one booted device. Every check starts
 * from the home screen, so one failure does not hide the next. Screenshots and a
 * summary go to `quality/report/native-<platform>`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { assert } from "../lib/consumer.mjs";
import { ROOT, registeredSystems } from "../lib/packed.mjs";
import { CHECKS } from "./coverage.mjs";
import { openSession, until } from "./driver.mjs";

const [platform, appPath] = process.argv.slice(2);
assert(["ios", "android"].includes(platform) && appPath, "Usage: e2e.mjs <ios|android> <app>");
const isIos = platform === "ios";
const APP_ID = "dev.prism.gallery";
/** The same variable that `metro.config.js` of the gallery reads during the build. */
const systemId = process.env.PRISM_SYSTEM || "system-plr";
const systemName = registeredSystems().find((system) => system.id === systemId)?.name;
assert(systemName, `PRISM_SYSTEM="${systemId}" is not in config/design-systems.json`);
const report = join(ROOT, "quality", "report", `native-${platform}`);
mkdirSync(report, { recursive: true });

const sh = (command, ...args) => execFileSync(command, args, { encoding: "utf8" }).trim();
const device = isIos
  ? { name: sh("xcrun", "simctl", "getenv", "booted", "SIMULATOR_DEVICE_NAME"), system: "iOS" }
  : { name: sh("adb", "shell", "getprop", "ro.product.model"), system: "Android" };
device.version = isIos
  ? sh("xcrun", "simctl", "getenv", "booted", "SIMULATOR_RUNTIME_VERSION")
  : sh("adb", "shell", "getprop", "ro.build.version.release");

const driver = await openSession({
  platform,
  app: resolve(appPath),
  capabilities: isIos
    ? {
        "appium:udid": sh("xcrun", "simctl", "getenv", "booted", "SIMULATOR_UDID"),
        "appium:usePreinstalledWDA": true,
        "appium:prebuiltWDAPath": join(
          import.meta.dirname,
          "agent/WebDriverAgentRunner-Runner.app",
        ),
        "appium:simulatorStartupTimeout": 600_000,
        "appium:wdaLaunchTimeout": 600_000,
        "appium:wdaConnectionTimeout": 600_000,
        // The software keyboard is what covers a form on a phone.
        "appium:connectHardwareKeyboard": false,
      }
    : { "appium:appPackage": APP_ID, "appium:adbExecTimeout": 120_000 },
});

let shots = 0;
async function shot(name) {
  shots += 1;
  const file = `${String(shots).padStart(2, "0")}-${name}.png`;
  writeFileSync(join(report, file), await driver.screenshot());
}

const first = async (query, message) =>
  until(async () => (await query())[0], message ?? "The element is not on the screen");
const id = (testID) => first(() => driver.byId(testID), `No element with testID "${testID}"`);
const named = (text) => first(() => driver.byText(text), `No element named "${text}"`);
const gone = (text) =>
  until(async () => (await driver.byText(text)).length === 0, `"${text}" is still on the screen`);

/** Opening the keyboard scrolls the page: an element must stand still before it is tapped. */
async function settled(query, message) {
  let last;
  return until(async () => {
    const element = (await query())[0];
    const y = element && (await element.box()).y;
    const still = y !== undefined && y === last;
    last = y;
    await sleep(300);
    return still && element;
  }, message);
}

async function restart() {
  await driver.execute("mobile: terminateApp", isIos ? { bundleId: APP_ID } : { appId: APP_ID });
  await driver.execute("mobile: activateApp", isIos ? { bundleId: APP_ID } : { appId: APP_ID });
  await id("open-day");
}

/** Scroll until the whole element is between the system bars. */
async function reveal(query, message) {
  const { width, height } = await driver.window();
  const [top, bottom] = [70, height - 60];
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const [element] = await query();
    if (element) {
      const box = await element.box();
      if (box.height > 0 && box.y >= top && box.bottom <= bottom) return element;
      if (box.height > 0 && box.y < top) {
        await driver.drag({ x: width - 8, y: height * 0.35 }, { x: width - 8, y: height * 0.6 });
        continue;
      }
    }
    await driver.drag({ x: width - 8, y: height * 0.65 }, { x: width - 8, y: height * 0.35 });
  }
  throw new Error(message ?? "Scrolling did not reveal the element");
}
const revealId = (testID) => reveal(() => driver.byId(testID), `Cannot scroll to "${testID}"`);
const revealText = (text) => reveal(() => driver.byText(text), `Cannot scroll to "${text}"`);

async function open(screen) {
  await (await revealId(`open-${screen}`)).tap();
  await id("back");
  await sleep(300);
}

async function checked(element) {
  if (!isIos) return (await element.attribute("checked")) === "true";
  return /^(?:1|checked)|, checked/.test(String(await element.attribute("value")));
}

/** Each name must exist in `coverage.mjs`, which says what the check proves. */
const RUN = {
  async launch() {
    await named(systemName);
    await shot("home");
  },

  async "a day is filled in and saved"() {
    await open("day");
    await shot("day");
    await (await revealText("Read ten pages")).tap();
    await named("1 of 3 done");
    await (await revealId("save")).tap();
    await revealText("Choose a mood to save the day.");
    await shot("day-error");

    await (await revealId("mood")).tap();
    await named("How was the day?");
    await sleep(500);
    await shot("day-sheet");
    await (await named("Glad")).tap();
    await gone("How was the day?");

    // The toast leaves after five seconds, and a picture on a slow Mac can take that long.
    await (await revealId("save")).tap();
    await (await named("Undo")).tap();
    await gone("The day is saved");

    await (await revealId("mood")).tap();
    await (await settled(() => driver.byText("Glad"), "the list of moods did not stop")).tap();
    await gone("How was the day?");
    await (await revealId("save")).tap();
    await named("Day saved");
    const seen = Date.now();
    await shot("day-saved");
    process.stdout.write(`The picture of the toast took ${Date.now() - seen} ms\n`);
  },

  async "a slider follows the finger and lets the page scroll"() {
    await open("day");
    const slider = await revealId("energy");
    await named("5 of 10");
    const { x, y, width, height } = await slider.box();
    const middle = y + height / 2;
    await driver.drag({ x: x + width * 0.45, y: middle }, { x: x + width - 4, y: middle });
    await named("10 of 10");
    await shot("slider");
    // A vertical drag that starts on the slider belongs to the page.
    await driver.drag({ x: x + width * 0.5, y: middle }, { x: x + width * 0.5, y: middle - 180 });
    await named("10 of 10");
    const moved = await (await id("energy")).box();
    assert(moved.y < y - 60, `the page did not scroll: ${y} -> ${moved.y}`);
  },

  async "a number field steps and accepts typing"() {
    await open("forms");
    const field = await revealId("amount");
    const row = await field.box();
    const [increase] = await driver.byText("Increase");
    await increase.tap();
    await until(async () => (await field.text()) === "25", "Increase did not add one step");
    await field.tap();
    await field.clear();
    await field.type("500");
    const heading = await settled(
      () => driver.byText("NumberField"),
      "the page did not stop under the keyboard",
    );
    await heading.tap();
    await until(async () => (await field.text()) === "100", "500 was not clamped to 100");
    assert(row.height >= 40, `the field is ${row.height} high`);
  },

  async "choices change and disabled ones do not"() {
    await open("forms");
    const plants = await revealText("Water the plants");
    assert(await checked(plants), "the first chore starts checked");
    await plants.tap();
    await until(async () => !(await checked(plants)), "the checkbox did not change");
    await (await revealText("Day")).tap();
    await until(async () => checked(await named("Day")), "the radio did not change");
    await (await revealText("Year is not available")).tap();
    assert(await checked(await named("Day")), "a disabled radio took the selection");
    const reminder = await revealText("Evening reminder");
    await reminder.tap();
    await until(async () => !(await checked(reminder)), "the switch did not change");
    await shot("choices");
  },

  async "a dialog blocks the screen and closes by its own ways"() {
    await open("overlays");
    await (await id("open-dialog")).tap();
    await named("Delete this day?");
    await sleep(400);
    await shot("dialog");
    assert((await driver.byId("open-sheet")).length === 0 || isIos, "the page is reachable");
    await (await named("Keep")).tap();
    await gone("Delete this day?");
    if (!isIos) {
      await (await id("open-dialog")).tap();
      await named("Delete this day?");
      await driver.back();
      await gone("Delete this day?");
      await id("back");
    }
    await (await id("open-dialog")).tap();
    await named("Delete this day?");
    await sleep(400);
    const { width } = await driver.window();
    await driver.drag({ x: width / 2, y: 90 }, { x: width / 2, y: 91 }, { milliseconds: 20 });
    await gone("Delete this day?");
  },

  async "a sheet moves above the keyboard and is dragged away"() {
    await open("overlays");
    await (await id("open-sheet")).tap();
    const input = await id("habit-name");
    await sleep(600);
    const resting = await input.box();
    await shot("sheet");
    await input.tap();
    await until(() => driver.keyboardShown(), "the keyboard did not open");
    // The system reports the keyboard before a slow emulator has drawn it.
    await until(
      async () => (await (await id("habit-name")).box()).y < resting.y - 100,
      `the sheet did not rise from ${resting.y}`,
      20_000,
    );
    await sleep(600);
    const { width, height } = await driver.window();
    const button = await (await id("sheet-done")).box();
    await shot("sheet-keyboard");
    assert(button.bottom < height - 180, `the button is under the keyboard: ${button.bottom}`);
    await (await id("habit-name")).clear();
    await (await id("habit-name")).type("Walking");
    await (await id("sheet-done")).tap();
    await named("Habit: Walking");

    await (await id("open-sheet")).tap();
    await id("habit-name");
    await sleep(700);
    const [title] = await driver.byText("Rename habit");
    const edge = (await title.box()).y - 14;
    await driver.drag({ x: width / 2, y: edge }, { x: width / 2, y: edge + 220 });
    await until(
      async () => (await driver.byId("habit-name")).length === 0,
      "dragging down did not close the sheet",
    );
  },

  async "a toast is swiped away or answered"() {
    await open("overlays");
    await (await revealId("toast-action")).tap();
    const toast = await named("Habit archived");
    await sleep(300);
    await shot("toast");
    const { height } = await driver.window();
    const box = await toast.box();
    assert(box.bottom < height, "the toast is below the screen");
    const { x, y } = await toast.center();
    await driver.drag({ x, y }, { x: x + 240, y }, { milliseconds: 150 });
    await gone("Habit archived");
    await (await id("toast-action")).tap();
    await (await named("Undo")).tap();
    await named("Restored");
  },

  async "buttons react, wait, and reach the touch target"() {
    await open("actions");
    await (await id("button-secondary")).tap();
    await named("Pressed 1 times");
    for (const variant of ["primary", "secondary", "outline", "ghost", "destructive", "link"]) {
      const { height } = await (await id(`button-${variant}`)).box();
      assert(height >= 43.5, `${variant} is ${height} high`);
    }
    await (await revealText("Load")).tap();
    await shot("actions");
    await (await revealText("Open Tuesday")).tap();
  },

  async "tabs switch and scroll"() {
    await open("layout");
    await (await named("Wed")).tap();
    await named("The plan for Wed");
    const { x, y } = await (await named("Wed")).center();
    await driver.drag({ x: x + 60, y }, { x: x - 160, y });
    await (await named("Sat")).tap();
    await named("The plan for Sat");
    await shot("layout");
    await revealText("This week");
    await shot("layout-end");
  },

  async "feedback states are drawn"() {
    await open("feedback");
    await named("Everything is saved");
    await shot("feedback");
    await revealText("No days yet");
    await shot("feedback-end");
  },

  async "three scripts are drawn"() {
    await open("type");
    await shot("type");
    await revealText("شب");
    await shot("type-scripts");
  },

  async "icons are drawn"() {
    await open("icons");
    await named("Search");
    await shot("icons");
  },

  async "a project component follows the system"() {
    await open("project");
    await shot("project");
    // The same week is shown twice; only the second one can be pressed.
    const tuesdays = await until(async () => {
      const found = await driver.byText("Tuesday, done");
      return found.length === 2 && found;
    }, "the two weeks do not name their days");
    await tuesdays[1].tap();
    await named("Tuesday, missed");
  },

  async "the support list comes from the installed manifest"() {
    await open("support");
    await named("Button");
    await shot("support");
  },

  async "the dark theme and right-to-left mirror the screen"() {
    await (await named("Dark")).tap();
    const toggle = await named("Right to left");
    await toggle.tap();
    await until(async () => checked(await named("Right to left")), "the direction did not change");
    await shot("dark-rtl-home");
    await open("forms");
    await shot("dark-rtl-forms");
    const { width } = await driver.window();
    const [heading] = await driver.byText("Textarea");
    const box = await heading.box();
    assert(box.right > width - 40, `the heading ends at ${box.right} of ${width}`);
    const field = await revealId("amount");
    const row = await field.box();
    const [increase] = await driver.byText("Increase");
    assert((await increase.box()).right <= row.x + 1, "the step buttons did not move to the left");
    await shot("dark-rtl-forms-numbers");
  },

  async "the largest text keeps every control readable"() {
    const setScale = (large) =>
      isIos
        ? sh(
            ...["xcrun", "simctl", "ui", "booted", "content_size"],
            large ? "accessibility-extra-extra-extra-large" : "large",
          )
        : sh("adb", "shell", "settings", "put", "system", "font_scale", large ? "2.0" : "1.0");
    // Android enlarges small text more than headings, so a small one is measured.
    const label = async () => (await named("31 components")).box();
    const usual = await label();
    setScale(true);
    try {
      await restart();
      const large = await label();
      assert(large.height > usual.height * 1.4, `text: ${usual.height} -> ${large.height}`);
      await shot("large-home");
      const { width } = await driver.window();
      await open("actions");
      await shot("large-actions");
      for (const variant of ["primary", "outline"]) {
        const box = await (await revealId(`button-${variant}`)).box();
        assert(box.height >= 43.5, `${variant} is ${box.height} high`);
        assert(box.right <= width + 1, `${variant} leaves the screen at ${box.right}`);
      }
      await driver.execute(
        "mobile: terminateApp",
        isIos ? { bundleId: APP_ID } : { appId: APP_ID },
      );
      await restart();
      await open("day");
      await shot("large-day");
    } finally {
      setScale(false);
    }
  },

  async "landscape keeps content beside the cutout"() {
    await open("forms");
    await driver.rotate("LANDSCAPE");
    try {
      await sleep(1200);
      await shot("landscape");
      const { width } = await driver.window();
      const box = await (await revealId("email")).box();
      assert(box.x >= 0 && box.right <= width, `the field is at ${box.x}..${box.right}`);
    } finally {
      await driver.rotate("PORTRAIT");
      await sleep(800);
    }
  },
};

const results = [];
for (const name of Object.keys(CHECKS)) {
  const started = Date.now();
  try {
    await restart();
    await RUN[name]();
    results.push({ name, passed: true, seconds: Math.round((Date.now() - started) / 1000) });
  } catch (error) {
    results.push({ name, passed: false, message: error.message });
    process.exitCode = 1;
    const file = `failed-${name.replace(/\W+/g, "-")}`;
    await shot(file).catch(() => undefined);
    await driver
      .source()
      .then((source) => writeFileSync(join(report, `${file}.xml`), source))
      .catch(() => undefined);
  }
  const { passed, message } = results.at(-1);
  process.stdout.write(
    `${passed ? "PASS" : "FAIL"} ${name}${message ? `\n     ${message}` : ""}\n`,
  );
}
await driver.close().catch(() => undefined);

const summary = [
  `# Native gallery on ${device.system} ${device.version}, ${device.name}`,
  "",
  "A release build installed from the packed packages, driven by real touches.",
  "",
  ...results.map(({ name, passed, message }) =>
    passed ? `- PASS ${name}` : `- FAIL ${name}: ${message}`,
  ),
  "",
  "NOT CHECKED: a physical phone, VoiceOver and TalkBack speech.",
  "",
].join("\n");
writeFileSync(join(report, "summary.md"), summary);
writeFileSync(join(report, "results.json"), JSON.stringify({ device, results }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
