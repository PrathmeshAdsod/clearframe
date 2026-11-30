import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const heading = (page, name) =>
  page.getByRole("heading", { name, exact: true });
const credentials = () => ({
  email: "clearframe-" + randomUUID() + "@example.invalid",
  password: randomUUID() + "Az4!",
});
async function authenticate(page, action, user) {
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await button(page, action).click();
}
test("account workspace persists across browsers and a one-use invitation grants an actual teammate their assigned role", async ({
  page,
  browser,
}) => {
  const owner = credentials(),
    editor = credentials();
  const workspace = "Harbour Studio",
    campaign = "Summer sound";
  const clause =
    "The photograph is licensed for organic marketing on the website in India.";
  await page.goto("/");
  await button(page, "Create workspace").click();
  await authenticate(page, "Create account", owner);
  await page.getByLabel("Workspace name").fill(workspace);
  await button(page, "Create workspace").click();
  await expect(heading(page, workspace)).toBeVisible();
  await button(page, "New campaign").click();
  await page.getByLabel("Campaign name").fill(campaign);
  await page.getByLabel("Territories", { exact: true }).fill("India");
  await page.getByLabel("Intended uses").fill("Organic marketing");
  await page.getByLabel("Channels", { exact: true }).fill("Website");
  await button(page, "Create campaign").click();
  await expect(heading(page, campaign)).toBeVisible();
  await page.getByLabel("Your working role").selectOption("producer");
  await button(page, "Private vault").click();
  await expect(button(page, "Open fictional sample")).toHaveCount(0);
  await page.getByLabel("Import private agreement").setInputFiles({
    name: "private-brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Local only. Fee CF-913.\n" + clause),
  });
  await expect(page.getByLabel("Source text")).toHaveValue(/Local only/);
  await button(page, "Team").click();
  await expect(page.getByRole("dialog")).toContainText(owner.email);
  await page.getByLabel("Teammate role").selectOption("editor");
  await button(page, "Create invitation link").click();
  const invite = page.getByLabel("Invitation link", { exact: true });
  await expect(invite).toHaveValue(/#invite=/);
  const inviteUrl = await invite.inputValue();
  const second = await browser.newContext(),
    third = await browser.newContext();
  try {
    const guest = await second.newPage();
    await guest.goto(inviteUrl);
    await button(guest, "Create an account").click();
    await authenticate(guest, "Create account", editor);
    await expect(heading(guest, workspace)).toBeVisible();
    await expect(guest.getByText(/invited as Editor/)).toBeVisible();
    await button(guest, "Accept invitation").click();
    await expect(heading(guest, campaign)).toBeVisible();
    await expect(guest.getByLabel("Your working role")).toHaveCount(0);
    await button(guest, "Assets").click();
    await button(guest, "Add asset").click();
    await guest
      .getByLabel("Shared creative asset")
      .setInputFiles("public/samples/dunes.jpg");
    await guest.getByLabel("Asset name").fill("Coast reference");
    await guest.getByLabel("Contributor").fill("Studio photographer");
    await guest.getByLabel("Required permissions").fill("Photography");
    await guest
      .getByRole("dialog")
      .getByRole("button", { name: "Add asset" })
      .click();
    await expect(guest.getByRole("dialog")).toHaveCount(0);
    await button(guest, "Private vault").click();
    await expect(button(guest, "private-brief.txt")).toHaveCount(0);
    await button(guest, "Workspaces").click();
    await expect(button(guest, new RegExp(workspace))).toBeVisible();
    await button(guest, "Sign out").click();
    const other = await third.newPage();
    await other.goto(inviteUrl);
    await button(other, "Create an account").click();
    await authenticate(other, "Create account", credentials());
    await expect(other.getByRole("alert")).toContainText(/already been used/);
    await button(other, "My workspaces").click();
    await expect(heading(other, "Create your first workspace")).toBeVisible();
    await expect(other.getByText(campaign)).toHaveCount(0);
    await guest.goto("/");
    await button(guest, "Sign in").click();
    await authenticate(guest, "Sign in", owner);
    await button(guest, new RegExp(workspace)).click();
    await expect(heading(guest, campaign)).toBeVisible();
    await guest.reload();
    await expect(heading(guest, campaign)).toBeVisible();
    await expect(guest.getByLabel("Your working role")).toHaveValue("producer");
    await button(guest, "Assets").click();
    await expect(
      guest.getByText("Coast reference", { exact: true }),
    ).toBeVisible();
    await button(guest, "Private vault").click();
    await expect(button(guest, "private-brief.txt")).toHaveCount(0);
    await button(page, "Close dialog").click();
    await page.getByLabel("Your working role").selectOption("reviewer");
    await button(page, "Private vault").click();
    await button(page, "private-brief.txt").click();
    await button(page, "Review manually").click();
    await page.getByLabel("Permission name").fill("Photography");
    await page.getByLabel("Agreement title").fill("Coast licence");
    await page.getByLabel("Section or page").fill("Publishing terms");
    await page.getByLabel("Exact excerpt to share").fill(clause);
    await page.getByLabel("Interpretation").selectOption("grant");
    await page.getByLabel("Licensed territories").fill("India");
    await page.getByLabel("Licensed channels").fill("Website");
    await page.getByLabel("Licensed uses").fill("Organic marketing");
    await button(page, "Preview exact disclosure").click();
    await button(page, "Verify and share").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await button(page, "Release center").click();
    await button(page, "Review and approve").click();
    await button(page, "Sign version 3").click();
    const download = page.waitForEvent("download");
    await button(page, "Export manifest").click();
    const manifest = JSON.parse(
      await readFile(await (await download).path(), "utf8"),
    );
    expect(manifest.campaign).toBe(campaign);
    expect(manifest.evidence[0].quote).toBe(clause);
    expect(manifest.evidence[0].reviewer).toBe(manifest.approvedBy.actor);
    expect(JSON.stringify(manifest)).not.toContain("CF-913");
    await expect(guest.getByLabel("Your working role")).toHaveValue("reviewer");
    await button(page, "Workspaces").click();
    await button(page, "Sign out").click();
    await expect(button(page, "Sign in")).toBeVisible();
    await page.reload();
    await expect(heading(page, "Can we release this cut?")).toBeVisible();
  } finally {
    await second.close();
    await third.close();
  }
});
