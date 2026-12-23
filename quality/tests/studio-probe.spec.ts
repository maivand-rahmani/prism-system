import { test } from "@playwright/test";

/** Temporary: shows what the preview frame receives in each engine. */
test("probe", async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = [];
    Object.assign(window, { probe: log });
    window.addEventListener("error", (event) => log.push(`error ${event.message}`));
    window.addEventListener("unhandledrejection", (event) => log.push(`reject ${event.reason}`));
    window.addEventListener("message", (event) =>
      log.push(
        `${event.data?.source}/${event.data?.type} origin=${event.origin} own=${location.origin} ` +
          `parent=${event.source === window.parent} child=${event.source === document.querySelector("iframe")?.contentWindow} ` +
          `keys=${Object.keys(event.data?.state ?? {})}`,
      ),
    );
  });
  page.on("console", (message) => console.log("CONSOLE", message.type(), message.text()));
  page.on("pageerror", (error) => console.log("PAGEERROR", error.message));
  await page.goto("http://127.0.0.1:4311/studio?system=system-a");
  await page.waitForTimeout(4000);
  for (const frame of page.frames()) {
    const state = await frame.evaluate(() => ({
      url: location.href,
      log: (window as unknown as { probe: string[] }).probe,
      frame: document.querySelector("iframe")?.getAttribute("style"),
      main: document.querySelector("main")?.outerHTML.slice(0, 400),
      ready: document.readyState,
    }));
    console.log("PROBE", JSON.stringify(state));
  }
});
