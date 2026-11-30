import React, { useState } from "react";
import fixtures from "./fixtures.json";
import { check, daysBetween } from "./domain.js";

// The preview uses the example client's change request and the same rights checks as the studio.
const original = fixtures.fixtures.auren;
const expanded = {
  ...original,
  version: 2,
  release: null,
  scope: {
    ...original.scope,
    territories: ["India", "France", "Germany"],
    uses: ["Organic marketing", "Paid advertising"],
    end: "2027-06-30",
  },
};

function CampaignPreview() {
  const [showExpansion, setExpansion] = useState(true);
  const current = showExpansion ? expanded : original;
  const blocked = new Set(
    check(current)
      .filter((row) => row.status !== "satisfied")
      .map((row) => row.key),
  ).size;
  return (
    <section
      className="brief-preview"
      aria-label="Interactive fictional campaign preview"
    >
      <p className="preview-meta">Fictional campaign preview</p>
      <h2>{original.name}</h2>
      <div
        className="brief-switch"
        role="group"
        aria-label="Preview distribution request"
      >
        <button
          type="button"
          aria-pressed={!showExpansion}
          onClick={() => setExpansion(false)}
        >
          Original brief
        </button>
        <button
          type="button"
          aria-pressed={showExpansion}
          onClick={() => setExpansion(true)}
        >
          Paid expansion
        </button>
      </div>
      <dl className="brief-facts">
        <dt>Territories</dt>
        <dd>{current.scope.territories.join(", ")}</dd>
        <dt>Usage</dt>
        <dd>{current.scope.uses.join(" + ")}</dd>
        <dt>Run length</dt>
        <dd>{daysBetween(current.scope.start, current.scope.end)} days</dd>
      </dl>
      <p className="brief-result" aria-live="polite">
        <span>Release decision</span>
        <strong>
          {blocked
            ? blocked + " permissions need review"
            : "Approved for release"}
        </strong>
      </p>
    </section>
  );
}

export function Landing({ invite, busy, error, enter }) {
  return (
    <main className="landing" id="main-content">
      <div className={invite ? "welcome invitation" : "welcome"}>
        <section className="welcome-copy">
          <h1>
            {invite ? (
              "Join your campaign team."
            ) : (
              <>
                Can we release
                <br />
                this cut?
              </>
            )}
          </h1>
          <p>
            {invite
              ? "Open the invitation in the browser you’ll use to collaborate. Your workspace lead assigns the role for this browser."
              : "Clear the rights behind every photo, film and soundtrack. Keep agreements private and sign off on the exact cut your team plans to release."}
          </p>
          <button className="primary large" disabled={busy} onClick={enter}>
            {busy
              ? "Opening studio…"
              : invite
                ? "Join campaign team"
                : "Open judge workspace"}{" "}
            <span aria-hidden="true">→</span>
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <p className="access-note">
            {invite
              ? "Your browser signs in automatically. On your first visit, share the displayed identity with your workspace lead."
              : "Your browser signs in automatically. No password or app installation required."}
          </p>
        </section>
        {!invite && <CampaignPreview />}
      </div>
      {!invite && (
        <section
          id="judge-access"
          className="access-guide"
          aria-labelledby="access-title"
        >
          <h2 id="access-title">Inside the judge workspace</h2>
          <div className="guide-grid">
            <div>
              <h3>Your own studio</h3>
              <p>
                Explore three fictional campaigns or start yours under{" "}
                <b>Campaigns → New campaign</b>. Return in the same browser to
                see your work.
              </p>
            </div>
            <div>
              <h3>Private agreements</h3>
              <p>
                Import a text file or PDF. Use on-device AI in supported desktop
                Chrome after its model downloads, or review the clause manually.
              </p>
            </div>
            <div>
              <h3>Team sign-off</h3>
              <p>
                Switch between the four demo roles or invite a teammate. Review
                the exact excerpt you share, then sign and export the cleared
                version.
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
