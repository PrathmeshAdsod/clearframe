import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const shot = process.env.CLEARFRAME_SCREENSHOTS;
async function open(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Approved for release." }),
  ).toBeVisible();
}
async function role(page, r) {
  await page.getByLabel("Active identity").selectOption(r);
  await expect(page.getByRole("navigation")).toBeVisible();
}
async function extractManual(page, sid) {
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  await page
    .getByLabel("Fictional agreement", { exact: true })
    .selectOption(sid);
  await page.getByRole("button", { name: "Open fictional sample" }).click();
  await page.getByRole("button", { name: "Review manually" }).click();
  const source = await page.getByLabel("Source text").inputValue();
  const quote = source.split("2. Media rights\n")[1].split("\n")[0];
  await page.getByLabel("Section or page").fill("Section 2 · Media rights");
  await page.getByLabel("Exact excerpt to share").fill(quote);
  await page.getByLabel("Interpretation").selectOption("grant");
  await page.getByLabel("Licensed territories").fill("*");
  await page.getByLabel("Licensed channels").fill("*");
  await page
    .getByLabel("Licensed uses")
    .fill("Organic marketing, Paid advertising");
  await page.getByLabel("Valid from").fill("2027-01-01");
  await page.getByLabel("Valid until").fill("2027-12-31");
  if (sid === "talent-02") await page.getByLabel("Maximum days").fill("200");
  const predecessors = page.getByLabel("This amendment supersedes");
  await expect(predecessors).toHaveCount(sid === "still-amend" ? 2 : 1);
  for (const predecessor of await predecessors.all()) await predecessor.check();
  await page.getByRole("button", { name: "Preview exact disclosure" }).click();
  const preview = page.locator("pre");
  await expect(preview).toContainText(quote);
  await expect(preview).not.toContainText("48,750");
  if (shot && sid === "music-02")
    await page.screenshot({
      path: "docs/screenshots/selective-disclosure.png",
    });
  await page.getByRole("button", { name: "Verify and share" }).click();
  await expect(
    page.getByRole("button", { name: "Verify and share" }),
  ).toHaveCount(0);
}
test("AUREN expansion, confidential review, separate identities, replacement and historical releases", async ({
  page,
}) => {
  await open(page);
  if (shot) await page.screenshot({ path: "docs/screenshots/campaign.png" });
  await page.getByRole("button", { name: "Edit usage" }).click();
  await page
    .getByLabel("Territories", { exact: true })
    .fill("India, France, Germany");
  await page
    .getByLabel("Intended uses")
    .fill("Organic marketing, Paid advertising");
  await page.getByLabel("End date").fill("2027-06-30");
  await page.getByRole("button", { name: "Save new scope" }).click();
  await expect(
    page.getByRole("heading", { name: "3 permissions need review." }),
  ).toBeVisible();
  const comparison = page.getByRole("table", { name: "Scope changes" });
  await expect(
    comparison.getByRole("columnheader", { name: "V1 · Signed" }),
  ).toBeVisible();
  await expect(
    comparison.getByRole("cell", { name: "India, France, Germany" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Talent likeness.*TALENT-01/i })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Performance & likeness release",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  if (shot) await page.screenshot({ path: "docs/screenshots/expansion.png" });
  await role(page, "producer");
  await extractManual(page, "music-02");
  await role(page, "editor");
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await page.getByRole("button", { name: /The courtyard Terraced/ }).click();
  await page
    .getByRole("button", { name: "Replace asset", exact: true })
    .click();
  await page.getByLabel("Media source").selectOption("dunes");
  await page
    .getByRole("button", { name: "Replace asset", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await role(page, "reviewer");
  await extractManual(page, "talent-02");
  await page
    .getByRole("button", { name: "Release center", exact: true })
    .click();
  await page.getByRole("button", { name: "Review and approve" }).click();
  await page.getByRole("button", { name: "Sign version 5" }).click();
  await expect(
    page.getByRole("button", { name: "Export manifest" }),
  ).toBeVisible();
  if (shot) await page.screenshot({ path: "docs/screenshots/release.png" });
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export manifest" }).click();
  const doc = JSON.parse(await readFile(await (await pending).path(), "utf8"));
  await page.getByText("Inspect release manifest", { exact: true }).click();
  expect(
    JSON.parse(await page.getByLabel("Release manifest JSON").innerText()),
  ).toEqual(doc);
  expect(doc.version).toBe(5);
  expect(doc.checks.every((x) => x.status === "satisfied")).toBeTruthy();
  expect(JSON.stringify(doc)).not.toContain("48,750");
  await page.getByRole("button", { name: "Version history" }).click();
  await page
    .getByRole("button", { name: /Version 1 · Original brief/ })
    .click();
  await expect(page.getByText("Viewing historical version 1.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Export manifest" }),
  ).toBeVisible();
});
test("fresh studio, conflicting evidence and a custom campaign from upload through signed export", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: /Still Objects in Focus/ }).click();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(
    page.getByText("Conflicting evidence", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: "New campaign" }).click();
  await page.getByLabel("Campaign name").fill("Field archive");
  await page.getByRole("button", { name: "Create campaign" }).click();
  await expect(
    page.getByRole("heading", { name: "Field archive" }),
  ).toBeVisible();
  await role(page, "editor");
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await page.getByRole("button", { name: "Add asset" }).click();
  await page
    .getByLabel("Shared creative asset")
    .setInputFiles("public/samples/dunes.jpg");
  await page.getByLabel("Asset name").fill("Location still");
  await page.getByLabel("Contributor").fill("Freelance photographer");
  await page.getByLabel("Required permissions").fill("Photography consent");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add asset" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(
    page.getByText("Missing evidence", { exact: true }),
  ).toBeVisible();
  await role(page, "reviewer");
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  const clause =
    "The location still can run in India on the website and social media for organic marketing throughout 2027.";
  await page.getByLabel("Import private agreement").setInputFiles({
    name: "photographer-consent.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Section 1\n" + clause + "\nPrivate fee reference CF-082.",
    ),
  });
  await page.getByRole("button", { name: "Review manually" }).click();
  await page.getByLabel("Permission name").fill("Photography consent");
  await page.getByLabel("Agreement title").fill("Location still licence");
  await page.getByLabel("Section or page").fill("Section 1");
  await page.getByLabel("Exact excerpt to share").fill(clause);
  await page.getByLabel("Interpretation").selectOption("grant");
  await page.getByLabel("Licensed territories").fill("India");
  await page.getByLabel("Licensed channels").fill("Website, Social media");
  await page.getByLabel("Licensed uses").fill("Organic marketing");
  await page.getByLabel("Valid from").fill("2027-01-01");
  await page.getByLabel("Valid until").fill("2027-12-31");
  await page.getByRole("button", { name: "Preview exact disclosure" }).click();
  await expect(page.getByRole("dialog")).toContainText(clause);
  await page.getByRole("button", { name: "Verify and share" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Release center", exact: true })
    .click();
  await page.getByRole("button", { name: "Review and approve" }).click();
  await page.getByRole("button", { name: "Sign version 3" }).click();
  const exported = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export manifest" }).click();
  const manifest = JSON.parse(
    await readFile(await (await exported).path(), "utf8"),
  );
  expect(manifest.campaign).toBe("Field archive");
  expect(manifest.assets).toHaveLength(1);
  expect(manifest.assets[0].name).toBe("Location still");
  expect(manifest.evidence[0].quote).toBe(clause);
  expect(JSON.stringify(manifest)).not.toContain("CF-082");
});

test("Still resolves a contradictory rider and preserves the conflicting revision", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: /Still Objects in Focus/ }).click();
  await role(page, "reviewer");
  await extractManual(page, "still-amend");
  await page
    .getByRole("button", { name: "Release center", exact: true })
    .click();
  await page.getByRole("button", { name: "Review and approve" }).click();
  await page.getByRole("button", { name: "Sign version 3" }).click();
  await expect(
    page.getByRole("button", { name: "Export manifest" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Version history", exact: true })
    .click();
  await page.getByRole("button", { name: /Version 2 · evidence/i }).click();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(
    page.getByText("Conflicting evidence", { exact: true }),
  ).toBeVisible();
});

test("Horizon replacement clears the Germany restriction and retains the original India manifest", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: /Horizon Beyond the City/ }).click();
  await role(page, "editor");
  await page.getByRole("button", { name: "Assets", exact: true }).click();
  await page.getByRole("button", { name: /The courtyard Terraced/ }).click();
  await page
    .getByRole("button", { name: "Replace asset", exact: true })
    .click();
  await page.getByLabel("Media source").selectOption("dunes");
  await page
    .getByRole("button", { name: "Replace asset", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await role(page, "reviewer");
  await page
    .getByRole("button", { name: "Release center", exact: true })
    .click();
  await page.getByRole("button", { name: "Review and approve" }).click();
  await page.getByRole("button", { name: "Sign version 3" }).click();
  await expect(
    page.getByRole("button", { name: "Export manifest" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Version history", exact: true })
    .click();
  await page
    .getByRole("button", { name: /Version 1 · Original brief/ })
    .click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export manifest" }).click();
  const first = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(first.scope.territories).toEqual(["India"]);
  expect(first.assets.some((asset) => asset.id === "courtyard")).toBe(true);
});
