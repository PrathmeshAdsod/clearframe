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

export function Landing({
  invite,
  accountInvite,
  busy,
  error,
  enter,
  create,
  signIn,
}) {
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
              ? accountInvite
                ? "Sign in to see the workspace and role your teammate invited you to."
                : "Open this sample invitation in the browser you’ll use to collaborate."
              : "Clear the rights behind every photo, film and soundtrack. Keep agreements private and sign off on the exact cut your team plans to release."}
          </p>
          <div className="actions landing-actions">
            <button
              className="primary large"
              disabled={busy}
              onClick={invite ? (accountInvite ? signIn : enter) : create}
            >
              {invite
                ? accountInvite
                  ? "Sign in to join"
                  : busy
                    ? "Joining…"
                    : "Join campaign team"
                : "Create workspace"}{" "}
              <span aria-hidden="true">→</span>
            </button>
            {!invite && (
              <button className="textbtn" disabled={busy} onClick={enter}>
                {busy ? "Opening sample…" : "Explore sample workspace"}
              </button>
            )}
            {accountInvite && (
              <button className="textbtn" disabled={busy} onClick={create}>
                Create an account
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <p className="access-note">
            {invite
              ? accountInvite
                ? "This invitation grants one account access to the team."
                : "Your browser signs in automatically. On your first visit, share the displayed identity with the workspace lead."
              : "Sign in with email to return to your team’s work from any browser. The sample opens without an account."}
          </p>
        </section>
        {!invite && <CampaignPreview />}
      </div>
      {!invite && (
        <section
          id="workflow"
          className="access-guide"
          aria-labelledby="access-title"
        >
          <h2 id="access-title">From campaign brief to sign-off</h2>
          <div className="guide-grid">
            <div>
              <h3>Set the scope</h3>
              <p>
                Add the cut your team plans to release. Specify where it will
                run, on which channels, and for how long.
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
                Invite the people who own the assets and agreements. Share
                reviewed excerpts, resolve restrictions, and export the signed
                version.
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
