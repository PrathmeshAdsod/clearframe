// Capture the hosted application using a dedicated, prepared desktop Chrome profile.
import { chromium } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
const out = process.env.CLEARFRAME_CAPTURE_DIR || ".work/demo",
  origin =
    process.env.CLEARFRAME_URL || "https://clearframe-motion-2026.web.app";
const profile =
  process.env.CLEARFRAME_QA_PROFILE ||
  join(tmpdir(), "clearframe-native-qualification");
if (!process.env.CLEARFRAME_CHROME)
  throw Error(
    "Set CLEARFRAME_CHROME to desktop Chrome. Prepare the dedicated qualification profile first.",
  );
const child = spawn(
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
  { stdio: "ignore", windowsHide: true },
);
let browser;
for (let i = 0; i < 60 && !browser; i++) {
  await new Promise((r) => setTimeout(r, 500));
  try {
    const port = (
      await readFile(join(profile, "DevToolsActivePort"), "utf8")
    ).split("\n")[0];
    browser = await chromium.connectOverCDP("http://127.0.0.1:" + port);
  } catch {}
}
if (!browser) throw Error("Dedicated Chrome did not start");
const ctx = browser.contexts()[0],
  p = await ctx.newPage();
await p.setViewportSize({ width: 1440, height: 900 });
p.setDefaultTimeout(60000);
const cdp = await ctx.newCDPSession(p);
let scene = null,
  seq = 0,
  frames = [],
  writes = [];
cdp.on("Page.screencastFrame", async (ev) => {
  void cdp
    .send("Page.screencastFrameAck", { sessionId: ev.sessionId })
    .catch(() => {});
  if (!scene) return;
  const n = String(seq++).padStart(5, "0") + ".jpg";
  frames.push({ file: n, time: performance.now() / 1000 });
  writes.push(writeFile(join(out, scene, n), Buffer.from(ev.data, "base64")));
});
async function hold(ms = 850) {
  await p.waitForTimeout(ms);
}
async function start(s) {
  scene = s;
  seq = 0;
  frames = [];
  writes = [];
  await mkdir(join(out, s), { recursive: true });
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 88,
    maxWidth: 1440,
    maxHeight: 900,
    everyNthFrame: 2,
  });
  await hold(300);
  await frame();
}
async function frame() {
  const n = String(seq++).padStart(5, "0") + ".jpg";
  frames.push({ file: n, time: performance.now() / 1000 });
  await p.screenshot({ path: join(out, scene, n), type: "jpeg", quality: 90 });
}
async function end() {
  await hold();
  await frame();
  const name = scene;
  scene = null;
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);
  await writeFile(join(out, name, "frames.json"), JSON.stringify(frames));
  console.log("Recorded", name, frames.length);
}
const button = (name) => p.getByRole("button", { name, exact: true });
const click = async (name) => {
  await button(name).click();
  await hold(450);
};
async function still(name, element = p) {
  const dir = join(out, "stills");
  await mkdir(dir, { recursive: true });
  await element.screenshot({ path: join(dir, name + ".png") });
}
async function actRole(role) {
  await p.getByLabel("Active identity").selectOption(role);
  await p.getByRole("navigation").waitFor();
  await hold();
}
async function source(id) {
  await click("Private vault");
  await p.getByLabel("Fictional agreement", { exact: true }).selectOption(id);
  await click("Open fictional sample");
  await p.getByLabel("Source text").waitFor();
}
async function deviceResult() {
  await click("Extract on device");
  await p
    .getByText("Extraction source · ON_DEVICE", { exact: true })
    .waitFor({ timeout: 180000 });
  await p
    .getByText("Extraction source · ON_DEVICE", { exact: true })
    .evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await hold(1500);
  await still("device-" + scene);
}
async function confirmTerms(sid) {
  const original = await p.getByLabel("Source text").inputValue(),
    quote = original.split("2. Media rights\n")[1].split("\n")[0];
  await p.getByLabel("Exact excerpt to share").fill(quote);
  await p.getByLabel("Section or page").fill("Section 2 · Media rights");
  await p.getByLabel("Interpretation").selectOption("grant");
  await p.getByLabel("Licensed territories").fill("*");
  await p.getByLabel("Licensed channels").fill("*");
  await p
    .getByLabel("Licensed uses")
    .fill("Organic marketing, Paid advertising");
  await p.getByLabel("Valid from").fill("2027-01-01");
  await p.getByLabel("Valid until").fill("2027-12-31");
  await p.getByLabel("Maximum days").fill(sid === "talent-02" ? "200" : "");
  await p.getByLabel("Obligation or condition").fill("");
  await p.getByLabel("This amendment supersedes").check();
  await click("Preview exact disclosure");
  await still("preview-" + scene, p.getByRole("dialog"));
  await hold(1300);
  await click("Verify and share");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
}
async function recordCampaign() {
  await p.goto(origin + "/?capture=" + Date.now(), {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  try {
    await button("Explore sample workspace").waitFor({ timeout: 30000 });
  } catch (error) {
    if (error.name !== "TimeoutError") throw error;
    await p.reload({ waitUntil: "domcontentloaded", timeout: 90000 });
  }
  await click("Explore sample workspace");
  await p.getByRole("heading", { name: "Motion 2027" }).waitFor();
  await click("Campaigns");
  await click("Reset demo");
  await click("Start fresh workspace");
  await p.getByRole("dialog").waitFor({ state: "hidden", timeout: 120000 });
  await p.getByRole("heading", { name: "Approved for release." }).waitFor();
  await start("original");
  await still("original");
  await hold();
  await p
    .getByRole("button", { name: /Motion \/ hero film Index Post/ })
    .click();
  await p.locator("dialog video").evaluate((v) => {
    v.muted = true;
    return v.play();
  });
  await hold(4500);
  await click("Close dialog");
  await end();
  await start("scope");
  await click("Edit usage");
  await p
    .getByLabel("Territories", { exact: true })
    .fill("India, France, Germany");
  await hold(400);
  await p
    .getByLabel("Intended uses")
    .fill("Organic marketing, Paid advertising");
  await p.getByLabel("End date").fill("2027-06-30");
  await hold();
  await click("Save new scope");
  await p
    .getByRole("heading", { name: "3 permissions need review." })
    .waitFor();
  await still("expanded");
  await still("scope-table", p.getByRole("table", { name: "Scope changes" }));
  await still("permissions", p.locator(".release-summary"));
  await click("Evidence");
  await click("Needs review");
  await hold(1300);
  await end();
  await actRole("producer");
  await start("private");
  await source("music-02");
  await still("private-source");
  await p.getByLabel("Source text").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await hold(1200);
  await hold();
  await deviceResult();
  await end();
  await start("disclose");
  await confirmTerms("music-02");
  await end();
  await start("reconcile");
  await click("Evidence");
  await click("Inspect shared input");
  await p.getByText("Inspect reconciliation payload").click();
  await still("cloud-input", p.getByRole("dialog"));
  await hold(1100);
  await click("Reconcile in cloud");
  await p.getByRole("dialog").waitFor({ state: "hidden", timeout: 120000 });
  await p
    .getByText(/IN_CLOUD · Advisory/)
    .first()
    .scrollIntoViewIfNeeded();
  await still("cloud-answer");
  await still(
    "advisory",
    p
      .locator(".inset")
      .filter({ hasText: /IN_CLOUD · Advisory/ })
      .first(),
  );
  await hold(1500);
  await end();
  await actRole("editor");
  await start("replace");
  await click("Assets");
  await p.getByRole("button", { name: /The courtyard Terraced/ }).click();
  await hold();
  await click("Replace asset");
  await p.getByLabel("Media source").selectOption("dunes");
  await hold();
  await click("Replace asset");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await still("asset-replaced");
  await end();
  await actRole("reviewer");
  await start("extend");
  await source("talent-02");
  await deviceResult();
  await confirmTerms("talent-02");
  await end();
  await start("release");
  await click("Release center");
  await click("Review and approve");
  await click("Sign version 5");
  await button("Export manifest").waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await still("signed");
  const dl = p.waitForEvent("download");
  await click("Export manifest");
  const file = await dl;
  const m = JSON.parse(await readFile(await file.path(), "utf8"));
  if (m.version !== 5 || m.checks.some((r) => r.status !== "satisfied"))
    throw Error("Manifest does not match the approved release");
  await writeFile(
    join(out, "signed-manifest.json"),
    JSON.stringify(m, null, 2),
  );
  await p.getByText("Inspect release manifest", { exact: true }).click();
  await p.getByLabel("Release manifest JSON").scrollIntoViewIfNeeded();
  await hold(1600);
  await click("Version history");
  await p.getByRole("button", { name: /Version 1 · Original brief/ }).click();
  await hold();
  await end();
  await start("access");
  await click("Campaigns");
  await hold(1600);
  await p.goto(origin, { waitUntil: "domcontentloaded", timeout: 90000 });
  await button("Explore sample workspace").waitFor();
  await still("entry");
  await hold(1400);
  await end();
}
try {
  if (process.argv.includes("--advisory")) {
    await p.goto(origin, { waitUntil: "domcontentloaded" });
    await click("Explore sample workspace");
    await click("Evidence");
    const advisory = p
      .locator(".inset")
      .filter({ hasText: /IN_CLOUD · Advisory/ })
      .first();
    await advisory.waitFor();
    await still("advisory", advisory);
  } else {
    await recordCampaign();
  }
} catch (error) {
  await still("capture-interrupted").catch(() => {});
  console.error((await p.getByRole("alert").allTextContents()).join(" "));
  throw error;
} finally {
  await p.close();
  await browser.close();
  child.kill();
}
