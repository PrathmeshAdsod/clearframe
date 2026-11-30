import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { groundDraftTerms, markEmptyDimensions } from "../src/extraction.js";
import {
  check,
  apply,
  changes,
  ready,
  manifest,
  empty,
  scopeSchema,
  daysBetween,
} from "../src/domain.js";
const { fixtures } = JSON.parse(await readFile("src/fixtures.json", "utf8"));
const { auren, still, horizon } = fixtures;
test("a missing model territory stays unresolved even when the draft says grant", () => {
  const terms = {
    territories: [],
    channels: ["Website"],
    uses: ["Organic marketing"],
    effect: "grant",
  };
  assert.deepEqual(markEmptyDimensions(terms), {
    ...terms,
    territories: ["Unknown"],
    effect: "unclear",
  });
  assert.deepEqual(terms.territories, []);
  assert.equal(
    markEmptyDimensions({ ...terms, effect: "exclude" }).effect,
    "exclude",
  );
  assert.equal(
    groundDraftTerms(
      { ...terms, territories: ["*World*"] },
      "Worldwide campaign.",
    ).territories[0],
    "*",
  );
  assert.equal(
    groundDraftTerms({ ...terms, territories: ["*World*"] }, "India only.")
      .effect,
    "unclear",
  );
});
test("unrestricted draft dimensions need an explicit source phrase", () => {
  const draft = {
    effect: "grant",
    territories: ["Worldwide"],
    channels: ["*"],
    uses: ["Organic marketing"],
  };
  const source = "Worldwide organic marketing on the website is authorized.";
  const marked = groundDraftTerms(draft, source);
  assert.equal(marked.effect, "unclear");
  assert.deepEqual(marked.channels, ["Unknown"]);
  assert.deepEqual(marked.territories, ["*"]);
  assert.deepEqual(draft.channels, ["*"]);
  assert.deepEqual(
    groundDraftTerms(
      { ...draft, channels: ["Website"] },
      "All channels worldwide",
    ),
    {
      ...draft,
      territories: ["*"],
      channels: ["Website"],
    },
  );
});
const command = (state, type, data, role) =>
  apply(state, {
    type,
    data,
    role,
    actor: "test-" + role,
    time: 1700000000000,
  });
const expanded = {
  ...auren.scope,
  uses: ["Organic marketing", "Paid advertising"],
  territories: ["India", "Germany", "France"],
  end: "2027-06-30",
};
test("every seeded disclosure matches the digest and literal quote of its source", async () => {
  for (const state of Object.values(fixtures))
    for (const r of state.evidence) {
      const body = await readFile("public/samples/" + r.sourceFile);
      assert.equal(
        createHash("sha256").update(body).digest("hex"),
        r.sourceHash,
      );
      assert.ok(body.toString().includes(r.quote));
    }
});
test("expanded release invalidates exactly the three limited permissions and retains unrelated evidence", () => {
  const v2 = command(auren, "scope", expanded, "manager");
  assert.equal(ready(auren), true);
  assert.equal(ready(v2), false);
  assert.equal(v2.release, null);
  assert.deepEqual(
    new Set(
      check(v2)
        .filter((r) => r.status !== "satisfied")
        .map((r) => r.key),
    ),
    new Set(["Music synchronization", "Talent likeness", "Courtyard image"]),
  );
  assert.ok(
    changes(auren, v2).some(
      (r) => r.key === "Film edit" && r.change === "Evidence retained",
    ),
  );
  assert.equal(manifest(auren).version, 1);
  assert.throws(() => manifest(v2));
});
test("three real changes restore availability and only fresh human sign-off can release", () => {
  let s = command(auren, "scope", expanded, "manager");
  for (const id of ["talent-01", "music-01"]) {
    const old = s.evidence.find((r) => r.id === id);
    s = command(
      s,
      "evidence",
      {
        ...old,
        id: id + "-amend",
        supersedes: [id],
        terms: { ...old.terms, uses: ["*"], days: null },
      },
      id === "music-01" ? "producer" : "reviewer",
    );
  }
  const spare = s.assets.find((a) => a.id === "dunes");
  s = command(
    s,
    "replace",
    { previous: "courtyard", asset: { ...spare, id: "new-image" } },
    "editor",
  );
  assert.ok(ready(s));
  assert.throws(() => manifest(s));
  s = command(s, "release", {}, "reviewer");
  assert.equal(manifest(s).version, 5);
  assert.equal(manifest(s).approvedBy.actor, "test-reviewer");
});
test("independent scopes, contradictions, stale amendments and empty campaigns", () => {
  assert.equal(check(still)[0].status, "conflict");
  assert.equal(ready(horizon), false);
  assert.equal(ready(empty("Other", expanded)), false);
  assert.throws(() => command(still, "release", {}, "reviewer"));
  assert.throws(() => command(auren, "scope", expanded, "editor"));
  const prior = still.evidence[0];
  assert.throws(() =>
    command(
      still,
      "evidence",
      { ...prior, id: "extra", supersedes: ["unrelated"] },
      "reviewer",
    ),
  );
});
test("new asset with no evidence remains unresolved; attestations bind to scope and exact file", () => {
  let s = empty("Local", auren.scope);
  const a = { ...auren.assets[1], keys: ["new-right"] };
  s = command(s, "asset", { asset: a }, "editor");
  assert.equal(check(s)[0].status, "missing");
  const old = auren.evidence[0];
  s = command(
    s,
    "evidence",
    {
      ...old,
      key: "new-right",
      terms: { ...old.terms, obligation: "Credit Mira in caption" },
    },
    "producer",
  );
  assert.equal(check(s)[0].status, "obligation");
  s = command(s, "attest", { record: old.id, asset: a.id }, "reviewer");
  assert.ok(ready(s));
  assert.equal(
    check(
      command(s, "scope", { ...auren.scope, end: "2027-01-29" }, "manager"),
    )[0].status,
    "obligation",
  );
});
test("invalid dates, inclusive leap day and one-day threshold", () => {
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 3);
  assert.throws(() => scopeSchema.parse({ ...expanded, start: "2027-02-30" }));
  assert.throws(() => scopeSchema.parse({ ...expanded, end: "2026-01-01" }));
  const x = command(
    auren,
    "scope",
    { ...auren.scope, end: "2027-04-01" },
    "manager",
  );
  assert.ok(check(x).some((r) => r.reasons.includes("90-day limit")));
});
test("advisory content never changes release readiness", () => {
  const before = check(still);
  const after = command(
    still,
    "note",
    { source: "IN_CLOUD", body: "Ready" },
    "producer",
  );
  assert.deepEqual(check(after), before);
  assert.equal(ready(after), false);
});

test("unknown territories need evidence even when a grant was selected", () => {
  const state = structuredClone(auren);
  const record = state.evidence[0];
  record.terms = { ...record.terms, territories: ["Unknown"], effect: "grant" };
  assert.equal(
    check(state).find((row) => row.key === record.key).status,
    "missing",
  );
});

test("retired file identities cannot be reassigned to a later replacement", () => {
  const asset = auren.assets[0];
  const replaced = command(
    auren,
    "replace",
    { previous: asset.id, asset: { ...asset, id: "new-file" } },
    "editor",
  );
  assert.throws(
    () =>
      command(replaced, "replace", { previous: "new-file", asset }, "editor"),
    /already exists/,
  );
});

test("a wildcard grant cannot approve a campaign whose requested territory is unknown", () => {
  const state = structuredClone(auren);
  state.evidence = state.evidence.map((r) => ({
    ...r,
    terms: { ...r.terms, territories: ["*"] },
  }));
  assert.ok(ready(state));
  const changed = command(
    state,
    "scope",
    { ...state.scope, territories: ["Unknown"] },
    "manager",
  );
  assert.equal(ready(changed), false);
  assert.throws(() => command(changed, "release", {}, "reviewer"));
});
