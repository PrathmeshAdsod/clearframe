// Film two independent accounts in a new workspace. Credentials and invite URLs never enter the footage.
import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const origin =
  process.env.CLEARFRAME_URL || "https://clearframe-motion-2026.web.app";
const dir = join(process.env.CLEARFRAME_CAPTURE_DIR || ".work/demo", "stills");
const button = (page, name) => page.getByRole("button", { name, exact: true });
const browser = await chromium.launch({ channel: "chrome" });
async function newPage() {
  const page = await (
    await browser.newContext({ viewport: { width: 1440, height: 900 } })
  ).newPage();
  page.setDefaultTimeout(90000);
  return page;
}
async function register(page) {
  await page
    .getByLabel("Email address")
    .fill("film-" + randomUUID() + "@example.invalid");
  await page
    .getByLabel("Password", { exact: true })
    .fill(randomUUID() + "Az4!");
  await button(page, "Create account").click();
}
const snap = (el, name) => el.screenshot({ path: join(dir, name + ".png") });
try {
  await mkdir(dir, { recursive: true });
  const owner = await newPage();
  await owner.goto(origin, { waitUntil: "domcontentloaded" });
  await button(owner, "Create workspace").click();
  await register(owner);
  await owner.getByLabel("Workspace name").fill("Northline Studio");
  await button(owner, "Create workspace").click();
  await button(owner, "New campaign").click();
  await owner.getByLabel("Campaign name").fill("Dune studies");
  await owner.getByLabel("Territories", { exact: true }).fill("India");
  await owner.getByLabel("Intended uses").fill("Organic marketing");
  await owner.getByLabel("Channels", { exact: true }).fill("Website");
  await snap(owner.getByRole("dialog"), "team-campaign");
  await button(owner, "Create campaign").click();
  await owner
    .getByRole("heading", { name: "Dune studies", exact: true })
    .waitFor();
  await button(owner, "Team").click();
  await owner.getByLabel("Teammate role").selectOption("editor");
  await button(owner, "Create invitation link").click();
  const invite = owner.getByLabel("Invitation link", { exact: true });
  await invite.waitFor();
  const guest = await newPage();
  await guest.goto(await invite.inputValue(), {
    waitUntil: "domcontentloaded",
  });
  await button(guest, "Create an account").click();
  await register(guest);
  await guest.getByText(/invited as Editor/).waitFor();
  await snap(guest.locator("main"), "team-invite");
  await button(guest, "Accept invitation").click();
  await guest
    .getByRole("heading", { name: "Dune studies", exact: true })
    .waitFor();
  await button(guest, "Assets").click();
  await button(guest, "Add asset").click();
  await guest
    .getByLabel("Shared creative asset")
    .setInputFiles("public/samples/dunes.jpg");
  await guest.getByLabel("Asset name").fill("Dune study");
  await guest.getByLabel("Contributor").fill("Northline Studio");
  await guest.getByLabel("Required permissions").fill("Photography");
  await button(guest.getByRole("dialog"), "Add asset").click();
  await guest.getByRole("dialog").waitFor({ state: "hidden" });
  await guest.getByText("Dune study", { exact: true }).waitFor();
  await button(owner, "Close dialog").click();
  await button(owner, "Assets").click();
  const upload = owner.getByRole("button", {
    name: /Dune study Northline Studio/,
  });
  await upload.locator("img").waitFor();
  await upload.locator("img").evaluate((img) => img.decode());
  await snap(upload, "team-upload");
  console.log(
    "Recorded new campaign, accepted editor invitation and shared upload.",
  );
} catch (error) {
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      console.error(
        "Visible headings",
        await page.getByRole("heading").allTextContents(),
      );
      console.error(
        "Visible errors",
        await page.getByRole("alert").allTextContents(),
      );
    }
  }
  throw error;
} finally {
  await browser.close();
}
