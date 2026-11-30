import { test, expect } from "@playwright/test";

test("an unsigned visitor can compare the fictional briefs and read the access instructions", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Can we release this cut?" }),
  ).toBeVisible();
  await expect(page.locator("main img, main video, main svg")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Create workspace", exact: true }),
  ).toBeVisible();
  const preview = page.getByRole("region", {
    name: "Interactive fictional campaign preview",
  });
  await expect(preview).toContainText("3 permissions need review");
  await preview.getByRole("button", { name: "Original brief" }).click();
  await expect(preview).toContainText("Approved for release");
  await preview.getByRole("button", { name: "Paid expansion" }).click();
  await expect(preview).toContainText("181 days");
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Explore sample workspace" }),
  ).toBeEnabled();
});
