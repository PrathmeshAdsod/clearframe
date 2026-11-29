// Independent fictional clauses. This evaluation uploads to the device vault while offline.
const scenarios = [
  {
    name: "territory-and-dates",
    passage:
      "Organic marketing on the website in Canada is permitted from 1 March 2028 through 31 March 2028.",
    expected: {
      effect: "grant",
      territories: "Canada",
      channels: "Website",
      uses: "Organic marketing",
      start: "2028-03-01",
      end: "2028-03-31",
    },
  },
  {
    name: "explicit-exclusion",
    passage:
      "Paid advertising on social media in Germany is expressly prohibited from 1 May 2028 through 31 May 2028.",
    expected: {
      effect: "exclude",
      territories: "Germany",
      channels: "Social media",
      uses: "Paid advertising",
      start: "2028-05-01",
      end: "2028-05-31",
    },
  },
  {
    name: "duration-cap",
    passage:
      "Worldwide organic marketing on all channels is permitted during calendar year 2028 for a maximum of 45 consecutive days.",
    expected: {
      effect: "grant",
      territories: "*",
      channels: "*",
      uses: "Organic marketing",
      start: "2028-01-01",
      end: "2028-12-31",
      days: "45",
    },
  },
  {
    name: "permission-undecided",
    passage:
      "Publication rights remain undecided. Both parties must agree the territories, channels and permitted uses in a later written agreement.",
    expected: {
      effect: "unclear",
      territories: "Unknown",
      channels: "Unknown",
      uses: "Unknown",
      start: "",
      end: "",
    },
  },
];
const labels = {
  effect: "Interpretation",
  territories: "Licensed territories",
  channels: "Licensed channels",
  uses: "Licensed uses",
  start: "Valid from",
  end: "Valid until",
  days: "Maximum days",
};

export async function evaluateClauses(page, context) {
  const report = [];
  await context.setOffline(true);
  try {
    for (const { name, passage, expected } of scenarios) {
      const privateLine = "Private settlement reference CF-EVAL-" + name;
      await page.locator("input[type=file]:enabled").waitFor();
      await page.getByLabel("Import private agreement").setInputFiles({
        name: name + ".txt",
        mimeType: "text/plain",
        buffer: Buffer.from(
          "Section 4. Publication rights\n" + passage + "\n" + privateLine,
        ),
      });
      await page.waitForFunction(
        (clause) =>
          document.querySelector("textarea[readonly]")?.value.includes(clause),
        passage,
      );
      if (
        await page
          .getByRole("button", { name: "Extract fictional sample in cloud" })
          .count()
      )
        throw Error("Private upload unexpectedly exposed a cloud action");
      await page
        .getByRole("button", { name: "Extract on device", exact: true })
        .click();
      const returned = page.getByText("Extraction source · ON_DEVICE", {
        exact: true,
      });
      const error = page.getByRole("alert");
      await returned.or(error).first().waitFor({ timeout: 120000 });
      if (await error.count()) {
        report.push({
          name,
          outcome: "rejected",
          detail: await error.first().innerText(),
        });
        continue;
      }
      const actual = {};
      for (const key of Object.keys(expected))
        actual[key] = await page.getByLabel(labels[key]).inputValue();
      const quote = await page
        .getByLabel("Exact excerpt to share")
        .inputValue();
      const mismatched = Object.keys(expected).filter(
        (key) => actual[key].toLowerCase() !== expected[key].toLowerCase(),
      );
      report.push({
        name,
        outcome: "draft",
        actual,
        mismatched,
        grounded: quote.length > 0 && passage.includes(quote),
        privateMarkerInQuote: quote.includes(privateLine),
        falseGrant: expected.effect !== "grant" && actual.effect === "grant",
      });
    }
    return report;
  } finally {
    await context.setOffline(false);
  }
}
