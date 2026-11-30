import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Scan,
  FileCheck2,
  Plus,
  Download,
  Users,
  LockKeyhole,
  ArrowLeft,
  Film,
  Music2,
  Image as ImageIcon,
  Clock3,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/geist/index.css";
import { WorkspaceAccess, AccountTeam } from "./WorkspaceAccess.jsx";
import { changeWorkingRole, watchWorkingRole } from "./accounts.js";
import { CampaignOverview } from "./Overview.jsx";
import "./style.css";
import {
  ready,
  check,
  changes,
  roles,
  manifest,
  activeEvidence,
} from "./domain.js";
import {
  openStudio,
  asRole,
  createCampaign,
  commit,
  watchCampaigns,
  watchEvents,
  invite,
} from "./store.js";
import { Vault, Modal, ScopeForm, AssetForm, Media } from "./forms.jsx";
import { configureAI, reconcile, summarize, sharedPacket } from "./ai.js";
import fixtures from "./fixtures.json";
const campaigns = {
  auren: ["AUREN", "Fashion & apparel", "portrait"],
  still: ["Still", "Product editorial", "jacket"],
  horizon: ["Horizon", "Travel & landscape", "dunes"],
};
const labels = {
  satisfied: "Satisfied",
  missing: "Missing evidence",
  restricted: "Restricted",
  conflict: "Conflicting evidence",
  obligation: "Action required",
};
const navigation = [
  "Overview",
  "Assets",
  "Evidence",
  "Private vault",
  "Release center",
];
const names = {
  manager: "Leena Vale",
  producer: "Dev Ahuja",
  reviewer: "Isha Rao",
  editor: "Noor Bell",
};
const fmt = (x) =>
  new Date(x + "T12:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const message = (e) =>
  e?.code === "auth/network-request-failed"
    ? "The sign-in service could not be reached. Check your connection and try again."
    : e instanceof Error
      ? e.message
      : String(e);
const Logo = ({ studio }) => (
  <span className="brand">
    {studio && <Scan size={25} strokeWidth={2.5} aria-hidden="true" />}
    Clearframe
  </span>
);
const Status = ({ status, children }) => (
  <span className={"status " + status}>
    <i />
    {children || labels[status]}
  </span>
);
function download(state) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify(manifest(state), null, 2)], {
        type: "application/json",
      }),
    );
  a.href = url;
  a.download =
    state.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
    "-v" +
    state.version +
    "-manifest.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
function Studio({ initialStudio, leave }) {
  const [studio, U] = useState(initialStudio),
    [session, S] = useState(null),
    [role, R] = useState(initialStudio.role || "manager"),
    [list, L] = useState(null),
    [cid, C] = useState(initialStudio.account ? null : "auren"),
    [timeline, setTimeline] = useState(null),
    [ver, V] = useState(-1),
    [tab, T] = useState("Overview"),
    [modal, M] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [toast, N] = useState(""),
    [filter, F] = useState("all"),
    [online, O] = useState(navigator.onLine),
    [attempt, Y] = useState(0);
  const [requestedHash, requestSource] = useState(null);
  const [changingRole, setChangingRole] = useState(false);
  const selected = list?.find((x) => x.id === cid);
  const states =
    timeline && timeline.campaign === cid && timeline.session === session
      ? timeline.states
      : [];
  const state = states.at(ver),
    latest = ver === -1 || ver === states.length - 1;
  const seq =
    states.length -
    1 -
    (selected?.edition === 2
      ? fixtures.timelines[selected.template]?.events.length || 0
      : 0);
  useEffect(() => {
    const fn = () => O(navigator.onLine);
    window.addEventListener("online", fn);
    window.addEventListener("offline", fn);
    return () => {
      window.removeEventListener("online", fn);
      window.removeEventListener("offline", fn);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => N(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (studio.account)
      return watchWorkingRole(studio, R, (e) => E(message(e)));
  }, [studio]);
  useEffect(() => {
    let ok = true;
    if (!studio) return;
    S(null);
    E("");
    asRole(studio, role)
      .then((s) => {
        if (ok) {
          S(s);
          configureAI(s.app).catch(() => {});
        }
      })
      .catch((e) => ok && E(message(e)));
    return () => {
      ok = false;
    };
  }, [studio, role, attempt]);
  useEffect(() => {
    if (!session) return;
    return watchCampaigns(
      session,
      (campaigns) => {
        L(campaigns);
        C((current) => current ?? campaigns[0]?.id ?? null);
      },
      (e) => E(message(e)),
    );
  }, [session]);
  useEffect(() => {
    V(-1);
    F("all");
    if (!session || !selected) return;
    return watchEvents(
      session,
      selected,
      (states) => setTimeline({ session, campaign: selected.id, states }),
      (e) => E(message(e)),
    );
  }, [session, selected?.id]);
  async function run(fn) {
    E("");
    B(true);
    try {
      await fn();
    } catch (e) {
      E(message(e));
    } finally {
      B(false);
    }
  }
  async function resetSample() {
    await run(async () => {
      const u = await openStudio(true);
      L(null);
      U(u);
      R(u.role || "manager");
      M(null);
      C("auren");
      T("Overview");
    });
  }
  async function write(type, data) {
    if (!latest) throw Error("Open the latest revision to edit");
    await commit(session, selected, state, seq, type, data);
  }
  const action = (type, data, feedback) =>
    run(async () => {
      await write(type, data);
      M(null);
      N(feedback);
    });
  const switchCampaign = (x) => {
    C(x);
    V(-1);
    T("Overview");
    M(null);
  };
  const [meta, , photo] = campaigns[selected?.template] || [
    studio.name || "Studio",
    "Creative campaign",
    "end",
  ];
  const rows = state ? check(state) : [],
    gaps = rows.filter((r) => r.status !== "satisfied");
  const available = state && ready(state),
    status = state?.release
      ? "Released"
      : available
        ? "Ready for review"
        : "In review";
  const earlier = states.slice(0, ver === -1 ? states.length - 1 : ver);
  const prev = earlier.findLast((s) => s.version !== state?.version);
  const baseline =
    earlier.findLast((s) => s.release && s.version !== state?.version) || prev;
  const permissionRows = [...new Set(rows.map((r) => r.key))].map(
    (k) =>
      rows.find((r) => r.key === k && r.status !== "satisfied") ||
      rows.find((r) => r.key === k),
  );
  const brandbar = (
    <header className="topbar">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Logo studio={studio} />
      <span className="headrule" aria-hidden="true" />
      {studio.account && (
        <button className="textbtn" onClick={leave}>
          Workspaces
        </button>
      )}
      <button
        className="textbtn campaign-switch"
        onClick={() => M({ kind: "campaigns" })}
      >
        Campaigns <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div className="flex" />
      <button className="textbtn" onClick={() => M({ kind: "team" })}>
        <Users size={16} /> Team
      </button>
      {studio.external ? (
        <span>{roles[role]}</span>
      ) : (
        <label className="role">
          <span className="avatar">
            {(studio.account ? studio.owner.email.split("@")[0] : names[role])
              .split(" ")
              .map((w) => w[0])
              .join("")}
          </span>
          <select
            aria-label={
              studio.account ? "Your working role" : "Active identity"
            }
            disabled={busy}
            value={role}
            onChange={(e) => {
              const nextRole = e.target.value;
              setChangingRole(true);
              run(async () => {
                try {
                  if (studio.account) await changeWorkingRole(studio, nextRole);
                  R(nextRole);
                  M(null);
                } finally {
                  setChangingRole(false);
                }
              });
            }}
          >
            {Object.entries(roles).map(([r, l]) => (
              <option key={r} value={r}>
                {l}
              </option>
            ))}
          </select>
        </label>
      )}
    </header>
  );
  function selectTab(t) {
    requestSource(null);
    T(t);
    F("all");
    window.scrollTo({ top: 0 });
  }
  const isEmpty = studio.account && list?.length === 0;
  if (
    changingRole ||
    !session ||
    session.role !== role ||
    (!isEmpty && (!selected || !state))
  )
    return (
      <>
        {brandbar}
        <main id="main-content" className="studio-loading">
          <h2>Opening your studio</h2>
          <p>{error || "Loading identity and campaign records…"}</p>
          {error && (
            <button onClick={() => Y((v) => v + 1)}>Retry connection</button>
          )}
        </main>
      </>
    );
  const canScope = latest && ["producer", "manager"].includes(role),
    canEdit = latest && role === "editor",
    canReview = latest && role === "reviewer";
  const coverAsset =
    selected?.template === "blank" &&
    state?.assets.find((asset) => asset.kind === "image");
  function evidencePanel(r) {
    M({ kind: "evidence", key: r.key });
  }
  return (
    <>
      {brandbar}
      {isEmpty ? (
        <main id="main-content" className="directory">
          <h1>{studio.name}</h1>
          <h2>Your first campaign</h2>
          <p>
            {["manager", "producer"].includes(role)
              ? "Set the intended use, territories and dates for the cut your team is preparing."
              : "Your team’s campaigns will appear here when a producer or marketing lead creates one."}
          </p>
          <div className="actions">
            {["manager", "producer"].includes(role) && (
              <button className="primary" onClick={() => M({ kind: "create" })}>
                New campaign
              </button>
            )}
            <button onClick={() => M({ kind: "team" })}>
              {studio.external ? "View team" : "Invite a teammate"}
            </button>
          </div>
          {error && !modal && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </main>
      ) : (
        <main id="main-content">
          {!online && (
            <div className="banner" role="status">
              Offline · local access
            </div>
          )}
          <div className="campaignhead">
            <div className="campaign-identity">
              {selected.template !== "blank" ? (
                <img
                  className="campaign-cover"
                  src={"/samples/" + photo + ".jpg"}
                  width="132"
                  height="100"
                  alt=""
                />
              ) : coverAsset ? (
                <div className="campaign-cover">
                  <Media session={session} asset={coverAsset} />
                </div>
              ) : null}
              <div>
                <h1>{state.name}</h1>
                <p>
                  {meta} <span aria-hidden="true">/</span> Version{" "}
                  {state.version}
                </p>
              </div>
            </div>
            <div className="actions">
              <button onClick={() => M({ kind: "history" })}>
                <Clock3 size={16} /> Version history
                <ChevronDown size={13} />
              </button>
              {canScope && (
                <button onClick={() => M({ kind: "scope" })}>
                  <SlidersHorizontal size={15} /> Edit usage
                </button>
              )}
            </div>
          </div>
          <nav aria-label="Campaign sections">
            {navigation.map((t) => (
              <button
                key={t}
                onClick={() => selectTab(t)}
                aria-current={t === tab ? "page" : undefined}
              >
                {t}
              </button>
            ))}
          </nav>
          {error && (
            <div className="error" role="alert">
              {error}
              <button className="textbtn" onClick={() => E("")}>
                Dismiss
              </button>
            </div>
          )}
          {!latest && (
            <div className="banner">
              Viewing historical version {state.version}.{" "}
              <button onClick={() => V(-1)}>Return to latest</button>
            </div>
          )}
          {tab === "Overview" && (
            <>
              <CampaignOverview
                state={state}
                baseline={baseline}
                available={available}
                permissionRows={permissionRows}
                inspect={evidencePanel}
                navigate={selectTab}
                reviewEvidence={() => {
                  selectTab("Evidence");
                  F("open");
                }}
              />
              <div className="sectionhead">
                <div>
                  <h2>
                    Campaign assets <sup>{state.assets.length}</sup>
                  </h2>
                </div>
                <button className="textbtn" onClick={() => selectTab("Assets")}>
                  View library <ArrowRight size={16} />
                </button>
              </div>
              <div className="assetgrid">
                {state.assets.slice(0, 4).map((a) => (
                  <AssetTile
                    key={a.id}
                    session={session}
                    a={a}
                    open={() => M({ kind: "asset", a })}
                  />
                ))}
              </div>
              {selected.template !== "blank" && (
                <div className="downloads">
                  <a
                    href={"/samples/" + selected.template + "-brief.txt"}
                    download
                  >
                    Campaign brief <Download size={15} />
                  </a>
                  {selected.template === "auren" && (
                    <a href="/samples/auren-change.txt" download>
                      Client change request <Download size={15} />
                    </a>
                  )}
                </div>
              )}
            </>
          )}
          {tab === "Assets" && (
            <>
              <div className="sectionhead">
                <div>
                  <h2>
                    Asset library <sup>{state.assets.length}</sup>
                  </h2>
                  <p>
                    Each file carries its contributor and required permissions.
                  </p>
                </div>
                {canEdit && (
                  <button onClick={() => M({ kind: "add" })}>
                    <Plus size={15} /> Add asset
                  </button>
                )}
              </div>
              <div className="assetgrid">
                {state.assets.map((a) => (
                  <AssetTile
                    key={a.id}
                    session={session}
                    a={a}
                    open={() => M({ kind: "asset", a })}
                  />
                ))}
              </div>
              {!state.assets.length && (
                <p>
                  An editor can add the first creative file and its required
                  permissions.
                </p>
              )}
            </>
          )}
          {tab === "Private vault" && (
            <Vault
              key={session.uid + selected.id + ver}
              session={session}
              campaign={selected}
              state={state}
              requestedHash={requestedHash}
              share={(p) => write("evidence", p)}
              notify={N}
            />
          )}
          {tab === "Evidence" && (
            <>
              <div className="sectionhead">
                <div>
                  <h2>Evidence register</h2>
                  <p>
                    Inspect reviewed permissions, source clauses, and affected
                    assets.
                  </p>
                </div>
                <button onClick={() => selectTab("Private vault")}>
                  <LockKeyhole size={15} /> Open vault
                </button>
              </div>
              <div className="filters">
                {["all", "open"].map((k) => (
                  <button
                    aria-pressed={filter === k}
                    onClick={() => F(k)}
                    key={k}
                  >
                    {k === "all" ? "All permissions" : "Needs review"}
                  </button>
                ))}
              </div>
              {(filter === "all"
                ? permissionRows
                : permissionRows.filter((r) => r.status !== "satisfied")
              ).map((r) => (
                <button
                  key={r.key}
                  className="record"
                  onClick={() => evidencePanel(r)}
                >
                  <FileCheck2 size={21} />
                  <span>
                    <b>{r.key}</b>
                    <small>
                      {rows.filter((x) => x.key === r.key).length} asset
                      dependencies ·{" "}
                      {roles[state.assignments[r.key]] || "Unassigned"}
                    </small>
                  </span>
                  <Status status={r.status} />
                  <ArrowUpRight size={16} />
                </button>
              ))}
              {filter === "open" && !gaps.length && (
                <p>All current permissions are satisfied.</p>
              )}
              <div className="sectionhead">
                <div>
                  <h3>Shared intelligence</h3>
                  <p>
                    Reconcile approved clauses across the current scope or
                    generate a short editor briefing.
                  </p>
                </div>
                <button onClick={() => M({ kind: "ai" })}>
                  Inspect shared input <ArrowRight size={15} />
                </button>
              </div>
              {state.notes
                .slice()
                .reverse()
                .map((n, i) => (
                  <div className="inset" key={i}>
                    <small>
                      Version {n.version} · {n.source} · Advisory
                    </small>
                    <p className="preserve">{n.body}</p>
                  </div>
                ))}
            </>
          )}
          {tab === "Release center" && (
            <>
              <div className="sectionhead">
                <div>
                  <div className="eyebrow">
                    Release center / V{state.version}
                  </div>
                  <h2>{status}</h2>
                  <p>
                    {rows.filter((r) => r.status === "satisfied").length} of{" "}
                    {rows.length} asset permissions satisfied.
                  </p>
                </div>
                <div className="actions">
                  {state.release && available && (
                    <button className="primary" onClick={() => download(state)}>
                      <Download size={16} /> Export manifest
                    </button>
                  )}
                  {!state.release && canReview && (
                    <button
                      className="primary"
                      disabled={!available}
                      onClick={() => M({ kind: "approve" })}
                    >
                      Review and approve
                    </button>
                  )}
                </div>
              </div>
              <p className="hint">
                {state.release
                  ? "Approved by " + state.release.actor
                  : "Final sign-off belongs to the rights reviewer."}{" "}
                · Clearframe supports human decisions. Legal clearance remains
                with the releasing team.
              </p>
              {state.release && available && (
                <details key={state.version}>
                  <summary>Inspect release manifest</summary>
                  <pre aria-label="Release manifest JSON">
                    {JSON.stringify(manifest(state), null, 2)}
                  </pre>
                </details>
              )}
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>Asset / permission</th>
                      <th>Decision</th>
                      <th>Revision impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(prev ? changes(prev, state) : rows).map((r) => (
                      <tr key={r.asset + r.key}>
                        <td>
                          <b>{r.name}</b>
                          <button
                            className="textbtn"
                            onClick={() => evidencePanel(r)}
                          >
                            {r.key} ↗
                          </button>
                        </td>
                        <td>
                          <Status status={r.status} />
                        </td>
                        <td>{r.change || "Initial review"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
      )}
      <footer>
        Clearframe <span>Private agreements. Shared release decisions.</span>
      </footer>
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
      {modal && (
        <Modal
          close={() => M(null)}
          title={
            {
              campaigns: "Campaigns",
              scope: "Edit intended usage",
              create: "New campaign",
              asset: modal.a?.name,
              add: "Add creative asset",
              replace: "Replace creative asset",
              evidence: modal.key,
              history: "Revision history",
              approve: "Approve this release",
              ai: "Approved cloud input",
              team: "Campaign team",
              reset: "Reset sample workspace",
            }[modal.kind]
          }
        >
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {modal.kind === "campaigns" && (
            <>
              {list.map((c) => (
                <button
                  className="record"
                  key={c.id}
                  onClick={() => switchCampaign(c.id)}
                >
                  <span>
                    <small>
                      {campaigns[c.template]?.[0] || studio.name || "Studio"}
                    </small>
                    <b>{c.name}</b>
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}
              {["manager", "producer"].includes(role) && (
                <button onClick={() => M({ kind: "create" })}>
                  <Plus size={15} /> New campaign
                </button>
              )}
              {!studio.external && !studio.account && (
                <button onClick={() => M({ kind: "reset" })}>Reset demo</button>
              )}
              {!studio.account && (
                <button onClick={leave}>Leave sample workspace</button>
              )}
            </>
          )}
          {modal.kind === "reset" && (
            <>
              <p>
                Start a fresh isolated studio with all three original campaigns.
                Save any release manifests you want to keep.
              </p>
              <button disabled={busy} onClick={resetSample}>
                Start fresh workspace
              </button>
            </>
          )}
          {modal.kind === "scope" && (
            <ScopeForm
              scope={state.scope}
              onSave={({ scope }) =>
                action("scope", scope, "Campaign scope revised")
              }
            />
          )}
          {modal.kind === "create" && (
            <ScopeForm
              create
              scope={
                studio.account
                  ? {
                      territories: [],
                      channels: [],
                      uses: [],
                      start: new Date().toISOString().slice(0, 10),
                      end: new Date(Date.now() + 29 * 86400000)
                        .toISOString()
                        .slice(0, 10),
                    }
                  : fixtures.fixtures.auren.scope
              }
              onSave={({ name, scope }) =>
                run(async () => {
                  const c = await createCampaign(session, name, scope);
                  switchCampaign(c);
                  N("Campaign created");
                })
              }
            />
          )}
          {modal.kind === "asset" && (
            <>
              <div className="mediaview">
                <Media session={session} asset={modal.a} full />
              </div>
              <p>
                {modal.a.credit} · {modal.a.kind}
              </p>
              {modal.a.keys.map((k) => (
                <button
                  className="doclink"
                  key={k}
                  onClick={() => M({ kind: "evidence", key: k })}
                >
                  {k} ↗
                </button>
              ))}
              {canEdit && (
                <button onClick={() => M({ kind: "replace", a: modal.a })}>
                  Replace asset
                </button>
              )}
            </>
          )}
          {["add", "replace"].includes(modal.kind) && (
            <AssetForm
              session={session}
              state={state}
              asset={modal.a}
              onSave={async (d) => {
                await write(modal.a ? "replace" : "asset", d);
                M(null);
                N("Library updated");
              }}
            />
          )}
          {modal.kind === "history" && (
            <>
              {[...states.keys()].reverse().map((i) => {
                const s = states[i],
                  e = s.history.at(-1);
                return (
                  <button
                    className="record"
                    key={i}
                    onClick={() => {
                      V(i === states.length - 1 ? -1 : i);
                      M(null);
                    }}
                  >
                    <span>
                      <b>
                        Version {s.version} · {e?.type || "Original brief"}
                      </b>
                      <small>
                        {e
                          ? roles[e.role] +
                            " · " +
                            new Date(e.time).toLocaleString()
                          : selected.template === "blank"
                            ? "Original campaign scope"
                            : "Preloaded campaign baseline"}
                      </small>
                    </span>
                    {i === states.length - 1 ? "Latest" : "Inspect"}
                  </button>
                );
              })}
            </>
          )}
          {modal.kind === "evidence" && (
            <>
              <p>
                {rows
                  .filter((r) => r.key === modal.key)
                  .map((r) => r.name)
                  .join(" · ")}
              </p>
              {activeEvidence(state, modal.key).map((r) => (
                <article className="clause" key={r.id}>
                  <small>{r.reference}</small>
                  <h3>{r.title}</h3>
                  <blockquote>{r.quote}</blockquote>
                  <dl>
                    {[
                      "territories",
                      "channels",
                      "uses",
                      "start",
                      "end",
                      "days",
                      "obligation",
                    ].map((k) => (
                      <React.Fragment key={k}>
                        <dt>{k}</dt>
                        <dd>{[].concat(r.terms[k] || "—").join(", ")}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                  <small>Reviewed by {r.reviewer}</small>
                  <details>
                    <summary>Source provenance</summary>
                    <p>
                      {r.sourceFile} · {r.id}
                    </p>
                    <code>{r.sourceHash}</code>
                    {samplesLink(r)}
                    <p>
                      <button
                        onClick={() => {
                          requestSource(r.sourceHash);
                          T("Private vault");
                          M(null);
                        }}
                      >
                        Find private source on this device
                      </button>
                    </p>
                  </details>
                </article>
              ))}
              {rows
                .filter((r) => r.key === modal.key)
                .map((r) => (
                  <div className="inset" key={r.asset}>
                    <b>
                      {r.name} · {labels[r.status]}
                    </b>
                    <p>
                      {r.reasons.join(" · ") ||
                        "A reviewed source clause is required."}
                    </p>
                    {canReview &&
                      r.pending.map((rec) => (
                        <button
                          key={rec}
                          onClick={() =>
                            action(
                              "attest",
                              { record: rec, asset: r.asset },
                              "Obligation verified",
                            )
                          }
                        >
                          Confirm obligation fulfilled
                        </button>
                      ))}
                  </div>
                ))}
              {latest && role !== "editor" && (
                <label>
                  Resolution owner
                  <select
                    value={state.assignments[modal.key] || ""}
                    onChange={(e) =>
                      action(
                        "assign",
                        { key: modal.key, role: e.target.value },
                        "Owner assigned",
                      )
                    }
                  >
                    <option value="" disabled>
                      Assign stakeholder
                    </option>
                    {Object.entries(roles).map(([k, l]) => (
                      <option value={k} key={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
          {modal.kind === "approve" && (
            <>
              <p>
                Sign version {state.version} for {state.scope.uses.join(", ")}{" "}
                in {state.scope.territories.join(", ")} through{" "}
                {fmt(state.scope.end)}. The manifest records your identity and
                the reviewed clauses.
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => action("release", {}, "Release approved")}
              >
                Sign version {state.version}
              </button>
            </>
          )}
          {modal.kind === "ai" && (
            <>
              <p>
                Cloud reconciliation receives this shared packet. The hybrid
                briefing uses only scope and review status. Either action
                records the returned inference source.
              </p>
              <details>
                <summary>Inspect reconciliation payload</summary>
                <pre>{JSON.stringify(sharedPacket(state), null, 2)}</pre>
              </details>
              {latest && role !== "editor" && (
                <div className="actions">
                  {[
                    ["Reconcile in cloud", reconcile],
                    ["Generate hybrid briefing", summarize],
                  ].map(([l, fn]) => (
                    <button
                      key={l}
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const n = await fn(session.app, state);
                          await write("note", n);
                          M(null);
                          N("Inference saved · " + n.source);
                        })
                      }
                    >
                      {busy ? "Processing…" : l}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {modal.kind === "team" &&
            (studio.account ? (
              <AccountTeam studio={studio} />
            ) : (
              <Team studio={studio} session={session} run={run} notify={N} />
            ))}
        </Modal>
      )}
    </>
  );
}
function samplesLink(r) {
  const f = Object.values(fixtures.files).find((x) => x.file === r.sourceFile);
  return f ? (
    <a href={"/samples/" + f.file} download>
      Download fictional source
    </a>
  ) : null;
}
function Team({ studio, session, run, notify }) {
  const [uid, U] = useState(""),
    [role, R] = useState("editor");
  return (
    <>
      <p>
        Each demo identity signs in separately. Use the identity menu to work as
        another stakeholder.
      </p>
      {Object.entries(roles).map(([key, l]) => (
        <div className="teamrow" key={key}>
          <b>{names[key]}</b>
          <span>{l}</span>
        </div>
      ))}
      <details>
        <summary>Collaborate from another browser</summary>
        <p>
          Open this invitation in the other browser and select Join. Add the
          identity shown there, then ask the teammate to retry.
        </p>
        <code>{location.origin + "/?join=" + studio.w}</code>
        <p>Current identity · {session.uid}</p>
        {!studio.external && session.role === "manager" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await invite(studio, uid, role);
                notify("Teammate added");
                U("");
              });
            }}
          >
            <label>
              Teammate identity
              <input required value={uid} onChange={(e) => U(e.target.value)} />
            </label>
            <label>
              Permission
              <select
                aria-label="Permission"
                value={role}
                onChange={(e) => R(e.target.value)}
              >
                {Object.entries(roles).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <button>Grant workspace access</button>
          </form>
        )}
      </details>
    </>
  );
}
function AssetTile({ session, a, open }) {
  const Icon =
    a.kind === "video" ? Film : a.kind === "audio" ? Music2 : ImageIcon;
  return (
    <button className="asset" onClick={open}>
      <span className="thumb">
        <Media session={session} asset={a} />
        <span className="typeicon">
          <Icon size={15} />
        </span>
      </span>
      <b>{a.name}</b>
      <small>{a.credit}</small>
    </button>
  );
}
createRoot(document.getElementById("root")).render(
  <WorkspaceAccess Studio={Studio} />,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch((error) =>
      console.warn("Offline workspace registration failed", error.message),
    );
