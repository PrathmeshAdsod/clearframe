// Exercises real UI routes in a disposable, authenticated judge workspace.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
const url =
  process.env.CLEARFRAME_URL || "https://clearframe-motion-2026.web.app";
// Playwright disables Chrome's component updater and model hints by default.
const profile =
  process.env.CLEARFRAME_QA_PROFILE ||
  join(tmpdir(), "clearframe-native-qualification");
let child, browser, ctx;
if (process.env.CLEARFRAME_CHROME) {
  child = spawn(
    process.env.CLEARFRAME_CHROME,
    [
      "--user-data-dir=" + profile,
      "--remote-debugging-port=0",
      "--remote-debugging-address=127.0.0.1",
      "--no-first-run",
      "--no-default-browser-check",
      "--enable-features=PromptAPIForGeminiNanoMultimodalInput",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  for (let i = 0; i < 60 && !browser; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      const port = (
        await readFile(join(profile, "DevToolsActivePort"), "utf8")
      ).split("\n")[0];
      browser = await chromium.connectOverCDP("http://127.0.0.1:" + port);
    } catch {}
  }
  if (!browser)
    throw Error("Could not attach to the dedicated qualification profile");
  ctx = browser.contexts()[0];
} else {
  ctx = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 1050 },
  });
}

const page = await ctx.newPage();
page.setDefaultTimeout(90000);
page.on("pageerror", (e) => console.log("Page error:", e.message));
page.on("console", (m) => {
  if (
    m.type() === "error" &&
    /content security policy|device|permissions policy/i.test(m.text())
  )
    console.log("Browser:", m.text().slice(0, 300));
});
const outcomes = {};
const errorText = async () =>
  await page.locator("[role=alert]").allTextContents();
async function until(test, timeout = 100000) {
  await page.waitForFunction(test, undefined, { timeout });
}
try {
  await page.goto(new URL("/?qa=" + Date.now(), url).href, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  await page.getByRole("button", { name: "Open judge workspace" }).click();
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  outcomes.chrome = await ctx.browser()?.version();
  outcomes.availability = await page.evaluate(
    async () =>
      globalThis.LanguageModel?.availability({
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      }) || "unavailable",
  );
  if (
    process.env.CLEARFRAME_PREPARE &&
    (await page.getByRole("button", { name: "Prepare device model" }).count())
  ) {
    await page.getByRole("button", { name: "Prepare device model" }).click();
    console.log("Preparing device model");
    await page.waitForFunction(
      () =>
        (document.querySelector(".tag")?.textContent.includes("available") &&
          !document
            .querySelector(".tag")
            ?.textContent.includes("unavailable")) ||
        !!document.querySelector("[role=alert]"),
      null,
      { timeout: 1800000 },
    );
  }
  await page.getByRole("button", { name: "Open fictional sample" }).click();
  await page.waitForSelector("iframe[data-device-runtime][data-ready=yes]", {
    state: "attached",
  });
  await page.getByRole("button", { name: "Extract on device" }).waitFor();
  console.log("Chrome model availability:", outcomes.availability);
  for (const [key, label] of [
    ["device", "Extract on device"],
    ["fixtureCloud", "Extract fictional sample in cloud"],
  ]) {
    const requests = [];
    const listener = (r) => {
      if (r.url().includes(":generateContent"))
        requests.push(new URL(r.url()).hostname);
    };
    page.on("request", listener);
    await page.getByRole("button", { name: label, exact: true }).click();
    try {
      await until(
        () =>
          !!document.querySelector("[role=alert]") ||
          !![...document.querySelectorAll("p")].find((x) =>
            x.textContent.includes("Extraction source ·"),
          ),
        key === "device" ? 1250000 : 100000,
      );
      outcomes[key] = {
        source: await page
          .locator("p")
          .filter({ hasText: "Extraction source ·" })
          .allTextContents(),
        errors: await errorText(),
        cloudRequests: requests,
      };
      if (outcomes[key].source.length) {
        outcomes[key].quote = await page
          .getByLabel("Exact excerpt to share")
          .inputValue();
        outcomes[key].fields = {
          territories: await page
            .getByLabel("Licensed territories")
            .inputValue(),
          uses: await page.getByLabel("Licensed uses").inputValue(),
          start: await page.getByLabel("Valid from").inputValue(),
          end: await page.getByLabel("Valid until").inputValue(),
        };
      }
    } catch (e) {
      outcomes[key] = { error: e.message, cloudRequests: requests };
    } finally {
      page.off("request", listener);
    }
    console.log(key, JSON.stringify(outcomes[key]));
    await page.getByRole("button", { name: "Open fictional sample" }).click();
  }
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  for (const [key, label] of [
    ["reconciliation", "Reconcile in cloud"],
    ["hybrid", "Generate hybrid briefing"],
  ]) {
    await page.getByRole("button", { name: "Inspect shared input" }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    try {
      await until(
        () =>
          !document.querySelector("dialog") ||
          !!document.querySelector("dialog [role=alert]"),
      );
      const err = await errorText();
      outcomes[key] = {
        error: err[0],
        advisory: await page
          .locator(".inset small")
          .first()
          .textContent({ timeout: 1000 })
          .catch(() => null),
      };
    } catch (e) {
      outcomes[key] = { error: e.message };
    }
    if (await page.getByRole("dialog").count())
      await page.getByRole("button", { name: "Close dialog" }).click();
    console.log(key, JSON.stringify(outcomes[key]));
  }
  console.log(JSON.stringify(outcomes, null, 2));
} finally {
  if (browser) await browser.close();
  else await ctx.close();
  child?.kill();
}
