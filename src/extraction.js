const dimensions = {
  territories: {
    alias: /^(worldwide|global|all territories)$/i,
    evidence:
      /\b(worldwide|global(?:ly)?|all (?:territories|countries)|any territory)\b/i,
  },
  channels: {
    alias: /^all (?:channels|media|platforms)$/i,
    evidence: /\b(?:all|any|every) (?:channels?|media|platforms?)\b/i,
  },
  uses: {
    alias: /^all (?:uses|purposes)$/i,
    evidence: /\b(?:all|any|every) (?:uses?|purposes?)\b/i,
  },
};

// An unsupported wildcard in an AI draft always needs a human decision.
// This never broadens an enumerated list or modifies a reviewed disclosure.
export function groundDraftTerms(terms, quote) {
  const result = { ...terms };
  for (const [key, rule] of Object.entries(dimensions)) {
    const values = terms[key].map((value) =>
      rule.alias.test(value) ? "*" : value,
    );
    if (values.includes("*") && !rule.evidence.test(quote)) {
      result[key] = [
        ...new Set(values.map((value) => (value === "*" ? "Unknown" : value))),
      ];
      if (result.effect === "grant") result.effect = "unclear";
    } else {
      result[key] = [...new Set(values)];
    }
  }
  return result;
}
