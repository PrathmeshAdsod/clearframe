import { test, expect } from "@playwright/test";

test("first sign-in recovers from a transient connection failure", async ({
  page,
}) => {
  let disconnected = false;
  await page.route(
    (url) => url.pathname.endsWith("/accounts:signUp"),
    (route) => {
      disconnected = true;
      return route.abort("connectionreset");
    },
    { times: 1 },
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Approved for release." }),
  ).toBeVisible();
  expect(disconnected).toBe(true);
});
const launch = async (page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Motion 2027" }),
  ).toBeVisible();
};
test("uploaded agreement stays private, rejected excerpt stays local, vault follows identity", async ({
  page,
  context,
}) => {
  // Explicitly exercise the browser without the optional Prompt API.
  await context.addInitScript(() => {
    Object.defineProperty(globalThis, "LanguageModel", {
      value: undefined,
      configurable: true,
    });
  });
  await launch(page);
  const all = [],
    cloud = [];
  context.on("request", (r) => {
    if (r.postData()?.includes("PRIVATE_TEST_FEE")) all.push(r.url());
    if (r.url().includes(":generateContent")) cloud.push(r.url());
  });
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  await page.getByLabel("Import private agreement").setInputFiles({
    name: "local-agreement.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Page one. India only. PRIVATE_TEST_FEE 15240."),
  });
  await expect(page.getByLabel("Source text")).toHaveValue(/PRIVATE_TEST_FEE/);
  await expect(
    page.getByRole("button", { name: "Extract fictional sample in cloud" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Extract on device" }).click();
  await expect(page.getByRole("alert")).toContainText(
    /local model unavailable/i,
  );
  expect(cloud).toEqual([]);
  expect(all).toEqual([]);
  await page.getByRole("button", { name: "Review manually" }).click();
  await page.getByLabel("Permission name").fill("Photography");
  await page.getByLabel("Agreement title").fill("Private grant");
  await page.getByLabel("Section or page").fill("Page one");
  await page.getByLabel("Exact excerpt to share").fill("India only.");
  await page.getByLabel("Licensed territories").fill("India");
  await page.getByLabel("Licensed uses").fill("Unknown");
  await page.getByLabel("Licensed channels").fill("Unknown");
  await page.getByRole("button", { name: "Preview exact disclosure" }).click();
  await expect(page.locator("pre")).not.toContainText("PRIVATE_TEST_FEE");
  await page.getByRole("button", { name: "Reject disclosure" }).click();
  await expect(page.locator("pre")).toHaveCount(0);
  await page.getByLabel("Active identity").selectOption("producer");
  await expect(
    page.getByRole("button", { name: "local-agreement.txt" }),
  ).toHaveCount(0);
  expect(all).toEqual([]);
});
test("teammate joins with a separate Firebase identity and receives only its granted role", async ({
  page,
  browser,
}) => {
  await launch(page);
  await page.getByRole("button", { name: "Team", exact: true }).click();
  await page.getByText("Collaborate from another browser").click();
  const url = await page.locator("dialog code").textContent();
  const other = await browser.newContext();
  try {
    const guest = await other.newPage();
    await guest.goto(url);
    await guest.getByRole("button", { name: "Join campaign team" }).click();
    const note = guest.getByRole("alert");
    await expect(note).toContainText("Ask the workspace lead");
    const uid = (await note.textContent()).match(/identity (\w+) in Team/)[1];
    await page.getByLabel("Teammate identity").fill(uid);
    await page.getByLabel("Permission", { exact: true }).selectOption("editor");
    await page.getByRole("button", { name: "Grant workspace access" }).click();
    await expect(page.getByRole("status")).toHaveText("Teammate added");
    await guest.getByRole("button", { name: "Join campaign team" }).click();
    await expect(
      guest.getByRole("heading", { name: "Motion 2027" }),
    ).toBeVisible();
    await expect(guest.getByLabel("Active identity")).toHaveCount(0);
    await expect(guest.getByRole("button", { name: "Edit usage" })).toHaveCount(
      0,
    );
    await guest.getByRole("button", { name: "Assets", exact: true }).click();
    await expect(
      guest.getByRole("button", { name: "Add asset" }),
    ).toBeVisible();
  } finally {
    await other.close();
  }
});
test("workspace reset yields a new isolated three-campaign studio", async ({
  page,
}) => {
  await launch(page);
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: "New campaign" }).click();
  await page.getByLabel("Campaign name").fill("Reset proof");
  await page.getByRole("button", { name: "Create campaign" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset proof" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.getByRole("button", { name: "Start fresh workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Motion 2027" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Campaigns", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "Reset proof" }),
  ).toHaveCount(0);
});
