/**
 * A small W3C WebDriver client for Appium, with the few gestures the gallery
 * checks need. Coordinates and sizes are in points (iOS) or dp (Android).
 */
import { setTimeout as sleep } from "node:timers/promises";

const SERVER = "http://127.0.0.1:4723";
const ELEMENT = "element-6066-11e4-a52e-4f735466cecf";

async function call(method, path, body) {
  const response = await fetch(`${SERVER}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body && { body: JSON.stringify(body) }),
  });
  const { value } = await response.json();
  if (!response.ok) {
    throw new Error(
      `${method} ${path}: ${value?.error ?? response.status} ${value?.message ?? ""}`,
    );
  }
  return value;
}

async function retry(attempts, ...request) {
  try {
    return await call(...request);
  } catch (error) {
    process.stdout.write(`${error.message}\n`);
    if (attempts <= 1) throw error;
    await sleep(15_000);
    return retry(attempts - 1, ...request);
  }
}

const quote = (text) => JSON.stringify(text);

export async function openSession({ platform, app, capabilities }) {
  const isIos = platform === "ios";
  // On a slow Mac the driver gives up on listing the simulators and calls the booted one unknown.
  const { sessionId } = await retry(3, "POST", "/session", {
    capabilities: {
      alwaysMatch: {
        platformName: isIos ? "iOS" : "Android",
        "appium:automationName": isIos ? "XCUITest" : "UiAutomator2",
        "appium:app": app,
        "appium:newCommandTimeout": 300,
        ...capabilities,
      },
    },
  });
  const session = `/session/${sessionId}`;
  const execute = (script, args = {}) =>
    call("POST", `${session}/execute/sync`, { script, args: [args] });
  // Android reports pixels; every measurement below is converted to dp.
  const scale = isIos ? 1 : (await execute("mobile: getDisplayDensity")) / 160;

  const driver = {
    platform,
    execute,
    close: () => call("DELETE", session),
    screenshot: async () => Buffer.from(await call("GET", `${session}/screenshot`), "base64"),
    source: () => call("GET", `${session}/source`),
    back: () => call("POST", `${session}/back`, {}),
    rotate: (orientation) => call("POST", `${session}/orientation`, { orientation }),

    async window() {
      const { width, height } = await call("GET", `${session}/window/rect`);
      return { width: width / scale, height: height / scale };
    },

    /** Elements by `testID`. */
    byId(id) {
      return isIos
        ? this.find("accessibility id", id)
        : this.find("-android uiautomator", `new UiSelector().resourceId(${quote(id)})`);
    },

    /** Elements whose accessible name or visible text is exactly `text`. */
    byText(text) {
      return isIos
        ? this.find("-ios predicate string", `label == ${quote(text)}`)
        : this.find("xpath", `//*[@text=${quote(text)} or @content-desc=${quote(text)}]`);
    },

    async find(using, value) {
      const found = await call("POST", `${session}/elements`, { using, value });
      return found.map((entry) => createElement(entry[ELEMENT]));
    },

    async keyboardShown() {
      return execute("mobile: isKeyboardShown");
    },

    /** Touch at one point, move to another, and lift. */
    async drag(from, to, { milliseconds = 350, hold = 0 } = {}) {
      const point = ({ x, y }) => ({ x: Math.round(x * scale), y: Math.round(y * scale) });
      await call("POST", `${session}/actions`, {
        actions: [
          {
            type: "pointer",
            id: "finger",
            parameters: { pointerType: "touch" },
            actions: [
              { type: "pointerMove", duration: 0, ...point(from) },
              { type: "pointerDown", button: 0 },
              { type: "pause", duration: 80 },
              { type: "pointerMove", duration: milliseconds, ...point(to) },
              { type: "pause", duration: hold },
              { type: "pointerUp", button: 0 },
            ],
          },
        ],
      });
      await sleep(400);
    },
  };

  function createElement(id) {
    const path = `${session}/element/${id}`;
    const element = {
      tap: () => call("POST", `${path}/click`, {}),
      type: (text) => call("POST", `${path}/value`, { text }),
      clear: () => call("POST", `${path}/clear`, {}),
      text: () => call("GET", `${path}/text`),
      attribute: (name) => call("GET", `${path}/attribute/${name}`),
      shown: () => call("GET", `${path}/displayed`),
      async box() {
        const { x, y, width, height } = await call("GET", `${path}/rect`);
        const [left, top, w, h] = [x, y, width, height].map((value) => value / scale);
        return { x: left, y: top, width: w, height: h, right: left + w, bottom: top + h };
      },
      async center() {
        const { x, y, width, height } = await element.box();
        return { x: x + width / 2, y: y + height / 2 };
      },
    };
    return element;
  }

  return driver;
}

/** Repeat until `probe` returns something truthy, or fail with `message`. */
export async function until(probe, message, milliseconds = 20_000) {
  const deadline = Date.now() + milliseconds;
  let failure;
  do {
    try {
      const value = await probe();
      if (value) return value;
      failure = undefined;
    } catch (error) {
      failure = error;
    }
    await sleep(250);
  } while (Date.now() < deadline);
  throw new Error(failure ? `${message} (${failure.message})` : message);
}
