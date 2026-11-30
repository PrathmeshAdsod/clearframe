import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { activeEvidence, daysBetween } from "./domain.js";

const dimensions = [
  ["territories", "Territories"],
  ["uses", "Usage"],
  ["channels", "Channels"],
];
const dates = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const day = (value) => new Date(value + "T12:00:00Z");
const hasValue = (list, value) =>
  list.some((item) => item.toLowerCase() === value.toLowerCase());
const sameList = (a, b) =>
  a.length === b.length && a.every((value) => hasValue(b, value));
function ScopeValues({ values, other, separator }) {
  return values.map((value, i) => (
    <React.Fragment key={value}>
      {i > 0 && separator}
      {other && !hasValue(other, value) ? <strong>{value}</strong> : value}
    </React.Fragment>
  ));
}
function DateRange({ scope, other }) {
  if (!other || (scope.start === other.start && scope.end === other.end))
    return dates.formatRange(day(scope.start), day(scope.end));
  const start = dates.format(day(scope.start)),
    end = dates.format(day(scope.end));
  return (
    <>
      {scope.start !== other.start ? <strong>{start}</strong> : start} –{" "}
      {scope.end !== other.end ? <strong>{end}</strong> : end}
    </>
  );
}
function scopeStatus(state) {
  return state.release ? "Signed" : "Unsigned";
}
function ScopeTable({ state, baseline, available }) {
  const current = state.scope,
    old = baseline?.scope;
  const compare =
    old &&
    (old.start !== current.start ||
      old.end !== current.end ||
      dimensions.some(([key]) => !sameList(old[key], current[key])));
  const showChannels = !compare || !sameList(old.channels, current.channels);
  return (
    <section className="scope-sheet" aria-labelledby="scope-title">
      <h2 id="scope-title">{compare ? "Scope changes" : "Campaign scope"}</h2>
      <table
        className={"scope-table" + (compare ? " compare" : "")}
        aria-labelledby="scope-title"
      >
        <thead>
          <tr>
            <td />
            {compare && (
              <th scope="col">
                V{baseline.version} · {scopeStatus(baseline)}
              </th>
            )}
            <th scope="col">
              V{state.version} ·{" "}
              {state.release
                ? "Signed"
                : available
                  ? "Ready for sign-off"
                  : "In review"}
            </th>
          </tr>
        </thead>
        <tbody>
          {dimensions
            .filter(([key]) => key !== "channels" || showChannels)
            .map(([key, title]) => (
              <tr key={key}>
                <th scope="row">{title}</th>
                {compare && (
                  <td>
                    <ScopeValues
                      values={old[key]}
                      separator={key === "uses" ? " + " : ", "}
                    />
                  </td>
                )}
                <td>
                  <ScopeValues
                    values={current[key]}
                    other={compare ? old[key] : null}
                    separator={key === "uses" ? " + " : ", "}
                  />
                </td>
              </tr>
            ))}
          <tr>
            <th scope="row">Dates</th>
            {compare && (
              <td>
                <DateRange scope={old} />
              </td>
            )}
            <td>
              <DateRange scope={current} other={compare ? old : null} />
            </td>
          </tr>
        </tbody>
      </table>
      {!showChannels && (
        <p className="scope-note">
          Channels in both versions · {current.channels.join(", ")}
        </p>
      )}
    </section>
  );
}

function reasonFor(row, records, scope) {
  if (row.status === "conflict") return "Reviewed sources disagree on this use";
  if (row.status === "obligation")
    return "A source condition needs confirmation";
  if (!records.length) return "No reviewed clause covers this permission";
  if (records.length === 1 && row.status === "restricted") {
    const terms = records[0].terms;
    return row.reasons
      .flatMap((reason) => reason.split(", "))
      .map((reason) => {
        if (reason === terms.days + "-day limit")
          return (
            terms.days +
            " days licensed · " +
            daysBetween(scope.start, scope.end) +
            " requested"
          );
        if (reason === "territories outside grant")
          return "Licensed for " + terms.territories.join(", ") + " only";
        if (reason === "uses outside grant")
          return (
            scope.uses.filter((use) => !hasValue(terms.uses, use)).join(", ") +
            " outside licence"
          );
        if (reason === "channels outside grant")
          return "Licensed for " + terms.channels.join(", ") + " only";
        return reason;
      })
      .join(" · ");
  }
  return row.reasons.join(" · ");
}

export function CampaignOverview({
  state,
  baseline,
  available,
  permissionRows,
  inspect,
  navigate,
  reviewEvidence,
}) {
  const open = permissionRows.filter((row) => row.status !== "satisfied");
  const heading = state.release
    ? "Approved for release."
    : available
      ? "Ready for sign-off."
      : open.length === 1
        ? "One permission needs review."
        : open.length
          ? open.length + " permissions need review."
          : "Add creative assets.";
  return (
    <>
      <ScopeTable state={state} baseline={baseline} available={available} />
      <section className="release-summary" aria-labelledby="decision-title">
        <div className="decision-heading">
          <h2 id="decision-title">{heading}</h2>
          {open.length ? (
            <button className="primary" onClick={reviewEvidence}>
              Review evidence <ArrowRight size={16} />
            </button>
          ) : state.assets.length > 0 ? (
            <button
              className="primary"
              onClick={() => navigate("Release center")}
            >
              Open release center <ArrowRight size={16} />
            </button>
          ) : (
            <button onClick={() => navigate("Assets")}>
              Open asset library <ArrowRight size={16} />
            </button>
          )}
        </div>
        {open.length ? (
          <ul className="issue-list">
            {open.map((row) => {
              const records = activeEvidence(state, row.key);
              const file = records.length === 1 && records[0].id;
              const reference =
                file && /^[a-z]+-\d+$/i.test(file)
                  ? file.toUpperCase()
                  : records.length
                    ? "View evidence"
                    : "Inspect gap";
              return (
                <li key={row.key}>
                  <button className="issue-row" onClick={() => inspect(row)}>
                    <strong>{row.key}</strong>
                    <span>{reasonFor(row, records, state.scope)}</span>
                    <b>
                      {reference} <ArrowUpRight size={15} />
                    </b>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>
            {state.release
              ? "The signed manifest links this cut to its approved scope and reviewed evidence."
              : available
                ? "All required permissions are satisfied. A rights reviewer can sign this version."
                : "Use the editor identity to add your first file and name the permissions it needs."}
          </p>
        )}
      </section>
    </>
  );
}
