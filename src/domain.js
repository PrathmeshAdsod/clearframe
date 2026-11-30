import { z } from "zod";

const label = z.string().trim().min(1).max(160);
const text = z.string().trim().max(1400);
const list = z
  .array(label)
  .min(1)
  .max(32)
  .refine((v) => new Set(v).size === v.length, "Remove duplicate values");
const iso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    "Invalid calendar date",
  );
export const scopeSchema = z
  .object({
    territories: list,
    channels: list,
    uses: list,
    start: iso,
    end: iso,
  })
  .strict()
  .refine((s) => s.start <= s.end, "End date precedes start")
  .refine(
    (s) => ![...s.territories, ...s.channels, ...s.uses].includes("*"),
    "Choose specific campaign requirements",
  );
export const termsSchema = z
  .object({
    territories: list,
    channels: list,
    uses: list,
    start: iso.nullable(),
    end: iso.nullable(),
    days: z.number().int().positive().max(36500).nullable(),
    effect: z.enum(["grant", "exclude", "unclear"]),
    obligation: text,
  })
  .strict()
  .refine(
    (t) => !t.start || !t.end || t.start <= t.end,
    "Invalid licence dates",
  );
export const evidenceSchema = z
  .object({
    id: label,
    key: label,
    title: label,
    reference: label,
    quote: z.string().trim().min(1).max(1200),
    terms: termsSchema,
    supersedes: z.array(label).max(32),
    sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
    sourceFile: label,
    reviewer: label,
  })
  .strict();
const assetSchema = z
  .object({
    id: label,
    name: label,
    credit: label,
    kind: z.enum(["image", "video", "audio", "document"]),
    file: label,
    keys: list,
  })
  .strict();
export const roles = {
  producer: "Producer",
  editor: "Editor",
  reviewer: "Rights reviewer",
  manager: "Marketing lead",
};
export const actions = {
  scope: ["manager", "producer"],
  asset: ["editor"],
  replace: ["editor"],
  evidence: ["producer", "reviewer"],
  attest: ["reviewer"],
  release: ["reviewer"],
  note: ["producer", "reviewer", "manager"],
  assign: ["manager", "producer", "reviewer"],
};
export const daysBetween = (start, end) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const all = (allowed, wanted) =>
  allowed.includes("*") || wanted.every((x) => allowed.some((a) => same(x, a)));
const overlaps = (allowed, wanted) =>
  allowed.includes("*") || wanted.some((x) => allowed.some((a) => same(x, a)));
const dimensions = ["territories", "channels", "uses"];
const containsUnknown = (scope) =>
  dimensions.some((key) => scope[key].some((value) => same(value, "Unknown")));
function compare(r, s) {
  const t = r.terms;
  if (t.effect === "unclear")
    return ["missing", "Reviewer marked the grant ambiguous"];
  if (containsUnknown(t))
    return ["missing", "A reviewed permission dimension is unknown"];
  if (t.effect === "exclude") {
    if (
      dimensions.every((k) => overlaps(t[k], s[k])) &&
      (!t.start || s.end >= t.start) &&
      (!t.end || s.start <= t.end)
    )
      return ["deny", "Explicit exclusion applies"];
    return ["neutral", "Exclusion outside this scope"];
  }
  const issues = dimensions
    .filter((k) => !all(t[k], s[k]))
    .map((k) => k + " outside grant");
  if (t.start && s.start < t.start) issues.push("starts before grant");
  if (t.end && s.end > t.end) issues.push("ends after grant");
  if (t.days && daysBetween(s.start, s.end) > t.days)
    issues.push(t.days + "-day limit");
  return issues.length
    ? ["limit", issues.join(", ")]
    : ["allow", "Reviewed scope covered"];
}
export function activeEvidence(state, key) {
  const records = state.evidence.filter((e) => e.key === key);
  const retired = new Set(records.flatMap((r) => r.supersedes));
  return records.filter((e) => !retired.has(e.id));
}
const evaluated = new WeakMap();
const predecessor = new WeakMap();
// A rule depends on the specified dimensions and on crossings of its date boundaries.
// Absolute dates inside the same permitted interval retain the same proof.
function dependency(record, scope) {
  const t = record.terms;
  if (t.effect === "unclear") return [record.id];
  const exclusion = t.effect === "exclude";
  const match = exclusion ? overlaps : all;
  return [
    record.id,
    ...["territories", "uses", "channels"].map((k) => match(t[k], scope[k])),
    !t.start || (exclusion ? scope.end : scope.start) >= t.start,
    !t.end || (exclusion ? scope.start : scope.end) <= t.end,
    exclusion || !t.days || daysBetween(scope.start, scope.end) <= t.days,
  ];
}
export function check(state) {
  if (evaluated.has(state)) return evaluated.get(state).rows;
  const original = predecessor.get(state);
  if (original && !evaluated.has(original)) check(original);
  const previous = original && evaluated.get(original).dependencies;
  const dependencies = new Map();
  const unresolvedScope = containsUnknown(state.scope);
  const rows = state.assets.flatMap((asset) =>
    asset.keys.map((key) => {
      const records = activeEvidence(state, key);
      const slot = JSON.stringify([asset.id, key]);
      const obligationState = records.some((r) => r.terms.obligation)
        ? [state.scope, state.attestations.filter((a) => a.asset === asset.id)]
        : null;
      const signature = JSON.stringify([
        unresolvedScope,
        records.map((r) => dependency(r, state.scope)),
        obligationState,
      ]);
      const old = previous?.get(slot);
      if (old?.signature === signature) {
        dependencies.set(slot, old);
        return old.row;
      }
      const found = records.map((r) => compare(r, state.scope));
      const has = (t) => found.some(([kind]) => kind === t);
      let status = "satisfied";
      if (has("allow") && (has("deny") || has("limit"))) status = "conflict";
      else if (has("deny") || has("limit")) status = "restricted";
      else if (unresolvedScope || has("missing") || !has("allow"))
        status = "missing";
      const obligations = records.filter(
        (r, i) => found[i][0] === "allow" && r.terms.obligation,
      );
      const pending = obligations.filter(
        (r) =>
          !state.attestations.some(
            (a) =>
              a.record === r.id &&
              a.asset === asset.id &&
              a.scope === JSON.stringify(state.scope),
          ),
      );
      if (status === "satisfied" && pending.length) status = "obligation";
      const row = {
        asset: asset.id,
        name: asset.name,
        key,
        status,
        reasons: [
          ...(unresolvedScope
            ? ["Campaign distribution scope is unknown"]
            : []),
          ...found.map(([, message]) => message),
          ...pending.map((r) => r.terms.obligation),
        ],
        evidence: records.map((r) => r.id),
        pending: pending.map((r) => r.id),
      };
      dependencies.set(slot, { signature, row });
      return row;
    }),
  );
  evaluated.set(state, { rows, dependencies });
  return rows;
}
export function ready(state) {
  const rows = check(state);
  return rows.length > 0 && rows.every((r) => r.status === "satisfied");
}
export function manifest(state) {
  if (!state.release || !ready(state))
    throw Error("Human release approval is required");
  return {
    format: "clearframe.release/1",
    campaign: state.name,
    version: state.version,
    scope: state.scope,
    approvedBy: state.release,
    assets: state.assets,
    checks: check(state),
    evidence: state.evidence.filter((r) =>
      check(state).some((c) => c.evidence.includes(r.id)),
    ),
    attestations: state.attestations,
    notice:
      "Decision support based on reviewed disclosures. Legal clearance remains with the releasing team.",
  };
}
export function empty(name, scope) {
  return {
    name: label.parse(name),
    version: 1,
    scope: scopeSchema.parse(scope),
    assets: [],
    evidence: [],
    attestations: [],
    release: null,
    notes: [],
    assignments: {},
    history: [],
  };
}
export function apply(state, cmd) {
  const { type, data, actor, role, time } = cmd;
  if (!actions[type]?.includes(role))
    throw Error("This identity cannot perform that action");
  if (!actor || !Number.isFinite(time))
    throw Error("Missing decision provenance");
  const next = structuredClone(state);
  if (type === "scope") {
    next.scope = scopeSchema.parse(data);
    if (JSON.stringify(next.scope) === JSON.stringify(state.scope))
      throw Error("Campaign scope is unchanged");
  }
  if (type === "asset" || type === "replace") {
    const asset = assetSchema.parse(data.asset);
    if (
      state.assets.some((a) => a.id === asset.id) ||
      state.retiredAssetIds?.includes(asset.id)
    )
      throw Error("Asset version already exists");
    if (type === "replace") {
      const i = next.assets.findIndex((a) => a.id === data.previous);
      if (i < 0) throw Error("Original asset was replaced");
      next.retiredAssetIds = [...(next.retiredAssetIds || []), data.previous];
      next.assets[i] = asset;
    } else next.assets.push(asset);
  }
  if (type === "evidence") {
    const r = evidenceSchema.parse({ ...data, reviewer: actor });
    if (next.evidence.some((e) => e.id === r.id)) throw Error("Already shared");
    if (
      r.supersedes.some(
        (id) => !activeEvidence(state, r.key).some((e) => e.id === id),
      )
    )
      throw Error(
        "Amendments must target current evidence for this permission",
      );
    next.evidence.push(r);
  }
  if (type === "attest") {
    if (
      !check(state).some(
        (c) => c.asset === data.asset && c.pending.includes(data.record),
      )
    )
      throw Error("No pending obligation here");
    next.attestations.push({
      record: data.record,
      asset: data.asset,
      scope: JSON.stringify(state.scope),
      actor,
      time,
    });
  }
  if (type === "release") {
    if (!ready(state) || state.release)
      throw Error(
        "Release requires satisfied evidence and an unsigned revision",
      );
    next.release = { actor, role, time };
  } else if (type === "assign") {
    if (!roles[data.role] || !check(state).some((c) => c.key === data.key))
      throw Error("Unknown permission or stakeholder");
    next.assignments[data.key] = data.role;
  } else if (type === "note") {
    next.notes.push({
      body: z.string().min(1).max(12000).parse(data.body),
      source: z.enum(["IN_CLOUD", "ON_DEVICE"]).parse(data.source),
      actor,
      time,
      version: state.version,
    });
  } else {
    next.version++;
    next.release = null;
  }
  next.history.push({ type, actor, role, time, version: next.version });
  predecessor.set(next, state);
  return next;
}
export function changes(previous, current) {
  const old = check(previous);
  return check(current).map((r) => {
    const p = old.find((x) => x.key === r.key && x.asset === r.asset);
    const preserved =
      p?.status === "satisfied" &&
      r.status === "satisfied" &&
      JSON.stringify(p.evidence) === JSON.stringify(r.evidence);
    return {
      ...r,
      change: preserved
        ? "Evidence retained"
        : !p
          ? "New dependency"
          : p.status !== r.status
            ? "Decision changed"
            : JSON.stringify(p.evidence) !== JSON.stringify(r.evidence)
              ? "Evidence changed"
              : "Rechecked",
    };
  });
}
