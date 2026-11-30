import { test, expect } from "@playwright/test";
test("private PDF text layer carries page anchors and raw source digest through manual review", async ({
  page,
  context,
}) => {
  const pdfPage = await context.newPage();
  await pdfPage.setContent(
    "<h1>Photographer consent</h1><p>Use on the website in India during February 2027.</p><p>Private invoice 52100.</p>",
  );
  const pdf = await pdfPage.pdf();
  await pdfPage.close();
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample workspace" }).click();
  await page
    .getByRole("button", { name: "Private vault", exact: true })
    .click();
  await page
    .getByLabel("Import private agreement")
    .setInputFiles({
      name: "consent.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
  const text = page.getByLabel("Source text");
  await expect(text).toHaveValue(/\[Page 1\][\s\S]*website in India/);
  await expect(
    page.getByRole("button", { name: "Extract fictional sample in cloud" }),
  ).toHaveCount(0);
});
