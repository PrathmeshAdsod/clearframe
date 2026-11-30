import { test, expect } from "@playwright/test";
test("built studio reopens its cached private source offline and reconnects to share a new revision", async ({
  page,
  context,
}) => {
  test.skip(
    !process.env.CLEARFRAME_BUILT,
    "Requires the production service worker",
  );
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  await page.getByLabel("Import private agreement").setInputFiles({
    name: "offline-rights.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Private offline review. A licence covering organic distribution in India.",
    ),
  });
  await expect(page.getByLabel("Source text")).toHaveValue(
    /Private offline review/,
  );
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  await page
    .getByRole("button", { name: "offline-rights.txt", exact: true })
    .click();
  await expect(page.getByLabel("Source text")).toHaveValue(
    /Private offline review/,
  );
  await expect(page.getByText("Offline · local access")).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Edit usage" }).click();
  await page.getByLabel("End date").fill("2027-02-15");
  await page.getByRole("button", { name: "Save new scope" }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("columnheader", { name: "V2 · Ready for sign-off" }),
  ).toBeVisible();
});
