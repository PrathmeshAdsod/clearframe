import React, { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight, FileText, LockKeyhole } from "lucide-react";
import { activeEvidence, roles } from "./domain.js";
import { upload, id, mediaUrl } from "./store.js";
import {
  availability,
  extractPrivate,
  extractFiction,
  prepareDevice,
} from "./ai.js";
import {
  listPrivate,
  ingest,
  sampleFile,
  disclosure,
  removePrivate,
} from "./vault.js";
import samples from "./fixtures.json";
export const csv = (v) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="modalhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close dialog" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ScopeForm({ scope, onSave, create = false }) {
  const [v, set] = useState(scope),
    [name, n] = useState("");
  const fields = [
    ["territories", "Territories"],
    ["uses", "Intended uses"],
    ["channels", "Channels"],
  ];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          name,
          scope: {
            ...v,
            ...Object.fromEntries(
              fields.map(([k]) => [k, Array.isArray(v[k]) ? v[k] : csv(v[k])]),
            ),
          },
        });
      }}
    >
      {create && (
        <label>
          Campaign name
          <input
            required
            value={name}
            onChange={(e) => n(e.target.value)}
            placeholder="Spring editorial"
          />
        </label>
      )}
      {fields.map(([k, label]) => (
        <label key={k}>
          {label}
          <input
            required
            aria-label={label}
            list={k + "-options"}
            value={Array.isArray(v[k]) ? v[k].join(", ") : v[k]}
            onChange={(e) => set({ ...v, [k]: e.target.value })}
          />
          <datalist id={k + "-options"}>
            {{
              uses: [
                "Organic marketing",
                "Paid advertising",
                "Organic marketing, Paid advertising",
              ],
              territories: ["India", "India, France, Germany", "Worldwide"],
              channels: ["Website", "Social media", "Website, Social media"],
            }[k].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
        </label>
      ))}
      <p className="hint">
        Separate multiple values with commas. Dates include the first and last
        day.
      </p>
      <div className="two">
        {["start", "end"].map((k) => (
          <label key={k}>
            {k === "start" ? "Start date" : "End date"}
            <input
              type="date"
              required
              value={v[k]}
              onChange={(e) => set({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <button className="primary">
        {create ? "Create campaign" : "Save new scope"}
      </button>
    </form>
  );
}
export function AssetForm({ session, state, asset, onSave }) {
  const [source, setSource] = useState("upload"),
    [file, setFile] = useState(null),
    [name, n] = useState(""),
    [keys, k] = useState(""),
    [credit, c] = useState(""),
    [error, err] = useState(""),
    [busy, b] = useState(false);
  const pick = (e) => {
    const val = e.target.value;
    setSource(val);
    const a = state.assets.find((x) => x.id === val);
    if (a) {
      n(a.name);
      k(a.keys.join(", "));
      c(a.credit);
    }
  };
  async function submit(e) {
    e.preventDefault();
    b(true);
    err("");
    try {
      const old = state.assets.find((x) => x.id === source);
      const path = old?.file || (await upload(session, file));
      const kind =
        old?.kind ||
        (file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("video/")
            ? "video"
            : file.type.startsWith("audio/")
              ? "audio"
              : "document");
      await onSave({
        asset: { id: id(), name, credit, keys: csv(keys), file: path, kind },
        ...(asset ? { previous: asset.id } : {}),
      });
    } catch (e) {
      err(e.message);
    } finally {
      b(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label>
        Media source
        <select value={source} onChange={pick}>
          <option value="upload">Upload creative file</option>
          {state.assets
            .filter((a) => a.id !== asset?.id)
            .map((a) => (
              <option value={a.id} key={a.id}>
                {a.name}
              </option>
            ))}
        </select>
      </label>
      {source === "upload" && (
        <label>
          Shared creative asset · up to 8 MiB
          <input
            type="file"
            required
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg,application/pdf"
            onChange={(e) => {
              setFile(e.target.files[0]);
              if (!name) n(e.target.files[0]?.name || "");
            }}
          />
        </label>
      )}
      <label>
        Asset name
        <input required value={name} onChange={(e) => n(e.target.value)} />
      </label>
      <label>
        Contributor
        <input required value={credit} onChange={(e) => c(e.target.value)} />
      </label>
      <label>
        Required permissions
        <input
          required
          value={keys}
          placeholder="Talent likeness, Campaign photography"
          onChange={(e) => k(e.target.value)}
        />
      </label>
      <p className="hint">
        List every contribution this exact file uses. Existing permission names
        link it to reviewed evidence.
      </p>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary">
        {busy ? "Saving…" : asset ? "Replace asset" : "Add asset"}
      </button>
    </form>
  );
}
export function Media({ session, asset, full = false }) {
  const [url, set] = useState(""),
    [err, E] = useState("");
  useEffect(() => {
    let alive = true,
      local;
    set("");
    E("");
    mediaUrl(session, asset.file)
      .then((x) => {
        local = x;
        if (alive) set(x);
        else if (x.startsWith("blob:")) URL.revokeObjectURL(x);
      })
      .catch((e) => E(e.message));
    return () => {
      alive = false;
      if (local?.startsWith("blob:")) URL.revokeObjectURL(local);
    };
  }, [session.w, asset.file]);
  if (err) return <span role="alert">{err}</span>;
  if (!url) return <span>Loading media…</span>;
  if (asset.kind === "image") return <img src={url} alt={asset.name} />;
  if (asset.kind === "video")
    return (
      <video
        controls={full}
        poster={
          asset.file === "motion.mp4" ? "/samples/portrait.jpg" : undefined
        }
        preload="metadata"
        src={url}
      />
    );
  if (asset.kind === "audio" && full) return <audio controls src={url} />;
  if (asset.kind === "document" && full)
    return (
      <a href={url} download>
        Download creative file <ArrowUpRight size={16} />
      </a>
    );
  return <div className="soundplate">{asset.kind === "audio" ? "∿" : "¶"}</div>;
}
export function Vault({
  session,
  state,
  campaign,
  share,
  notify,
  requestedHash,
}) {
  const owner = session.w + "|" + session.uid + "|" + campaign.id;
  const [docs, D] = useState([]),
    [doc, S] = useState(null),
    [selected, A] = useState(""),
    [draft, F] = useState(null),
    [preview, P] = useState(null),
    [sample, K] = useState("music-02"),
    [status, T] = useState(""),
    [source, Q] = useState(""),
    [available, V] = useState("checking"),
    [busy, B] = useState(false),
    [err, E] = useState("");
  const [deviceReady, deviceLoaded] = useState(false);
  const allowed = ["reviewer", "producer"].includes(session.role);
  useEffect(() => {
    listPrivate(owner)
      .then((records) => {
        D(records);
        if (requestedHash) {
          const match = records.find((r) => r.hash === requestedHash);
          if (match) select(match);
          else
            E(
              "This identity has no local source matching that fingerprint. Import the original to compare it with the shared excerpt.",
            );
        }
      })
      .catch((e) => E(e.message));
    availability().then(V);
  }, [owner, requestedHash]);
  function select(d) {
    S(d);
    A(d.body);
    F(null);
    P(null);
    Q("");
    T("");
    E("");
  }
  async function run(fn) {
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  async function add(file, sid) {
    const d = await ingest(file, owner, sid);
    D(await listPrivate(owner));
    select(d);
  }
  function form(v = null) {
    const meta = doc.sampleId ? samples.files[doc.sampleId] : null;
    F({
      id: id(),
      key: meta?.key || "",
      title: meta?.title || "",
      sourceFile: meta?.file || "Reviewed private agreement",
      reference: v?.reference || "",
      quote: v?.quote || "",
      supersedes: [],
      terms: v?.terms || {
        territories: [],
        channels: [],
        uses: [],
        days: null,
        start: null,
        end: null,
        effect: "unclear",
        obligation: "",
      },
    });
    P(null);
  }
  const update = (key, val) => {
    F({ ...draft, [key]: val });
    P(null);
  };
  const term = (key, val) => update("terms", { ...draft.terms, [key]: val });
  async function infer(cloud) {
    T(
      cloud
        ? "Processing bundled fiction in cloud…"
        : "Requesting on-device model…",
    );
    try {
      const out = cloud
        ? await extractFiction(session.app, doc.sampleId)
        : await extractPrivate(session.app, selected, (v) =>
            T("Device model download " + Math.round(100 * v) + "%"),
          );
      form(out);
      Q(out.source);
      T("Draft ready for review");
      V(await availability());
    } catch (error) {
      T("");
      throw error;
    }
  }
  return (
    <section>
      <iframe
        hidden
        title="Network-isolated private inference"
        data-device-runtime
        src="/device.html"
        onLoad={(e) => {
          e.currentTarget.dataset.ready = "yes";
          deviceLoaded(true);
        }}
      />
      <div className="sectionhead">
        <div>
          <div className="eyebrow">
            <LockKeyhole size={13} /> Private on this browser
          </div>
          <h2>Agreement vault</h2>
          <p>
            Read an agreement privately. Choose the exact clause your
            collaborators can see.
          </p>
        </div>
        <div className="actions">
          <span className="tag">Device model · {available}</span>
          {["downloadable", "downloading"].includes(available) && (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  T("Preparing Chrome’s local model…");
                  const next = await prepareDevice(session.app, (f) =>
                    T("Model download " + Math.round(f * 100) + "%"),
                  );
                  V(next);
                  T("Chrome model · " + next);
                })
              }
            >
              Prepare device model
            </button>
          )}
        </div>
      </div>
      {status && <p role="status">{status}</p>}
      <div className="vaultgrid">
        <div>
          <label>
            Import private agreement
            <input
              type="file"
              accept=".txt,.md,.pdf"
              disabled={busy}
              onChange={(e) => {
                if (e.target.files[0]) run(() => add(e.target.files[0], null));
              }}
            />
          </label>
          {!session.account && (
            <>
              <label>
                Fictional agreement
                <select
                  aria-label="Fictional agreement"
                  value={sample}
                  onChange={(e) => K(e.target.value)}
                >
                  {Object.entries(samples.files).map(([key, f]) => (
                    <option value={key} key={key}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </label>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => add(await sampleFile(sample), sample))
                }
              >
                Open fictional sample
              </button>
            </>
          )}
          <h3>My documents</h3>
          {docs.map((d) => (
            <button className="doclink" key={d.id} onClick={() => select(d)}>
              <FileText size={15} />
              {d.fileName}
            </button>
          ))}
        </div>
        <div>
          {!doc ? (
            <div className="empty">
              Open a document to inspect its source and prepare a disclosure.
            </div>
          ) : (
            <>
              <div className="sectionhead">
                <h3>{doc.fileName}</h3>
                <button
                  className="textbtn"
                  onClick={() =>
                    run(async () => {
                      await removePrivate(doc.id);
                      D(await listPrivate(owner));
                      S(null);
                      F(null);
                      P(null);
                    })
                  }
                >
                  Forget local copy
                </button>
              </div>
              <label>
                Source text · select a passage for extraction
                <textarea
                  rows="9"
                  readOnly
                  value={doc.body}
                  onSelect={(e) => {
                    const t = e.currentTarget;
                    A(
                      t.selectionStart === t.selectionEnd
                        ? doc.body
                        : t.value.slice(t.selectionStart, t.selectionEnd),
                    );
                  }}
                />
              </label>
              <div className="actions">
                <button
                  disabled={busy || !deviceReady}
                  onClick={() => run(() => infer(false))}
                >
                  {deviceReady
                    ? "Extract on device"
                    : "Loading private runtime…"}
                </button>
                {doc.sampleId && (
                  <button
                    disabled={busy}
                    onClick={() => run(() => infer(true))}
                  >
                    Extract fictional sample in cloud
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => {
                    form();
                    Q("Manual review");
                    T("");
                  }}
                >
                  Review manually
                </button>
              </div>
              {available === "unavailable" && (
                <p className="hint">
                  Local inference requires a supported desktop Chrome
                  installation and its downloaded model. Manual review is
                  available here.
                </p>
              )}

              {source && <p className="hint">Extraction source · {source}</p>}
              {draft && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => P(disclosure(doc, draft, session.uid)));
                  }}
                >
                  <h3>Review disclosure</h3>
                  <label>
                    Permission name
                    <input
                      required
                      list="keys"
                      value={draft.key}
                      onChange={(e) => update("key", e.target.value)}
                    />
                  </label>
                  <datalist id="keys">
                    {[...new Set(state.assets.flatMap((a) => a.keys))].map(
                      (k) => (
                        <option key={k}>{k}</option>
                      ),
                    )}
                  </datalist>
                  <div className="two">
                    {[
                      ["title", "Agreement title"],
                      ["sourceFile", "Shared source label"],
                      ["reference", "Section or page"],
                    ].map(([k, l]) => (
                      <label key={k}>
                        {l}
                        <input
                          required
                          value={draft[k]}
                          onChange={(e) => update(k, e.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                  <label>
                    Exact excerpt to share
                    <textarea
                      required
                      rows="3"
                      value={draft.quote}
                      onChange={(e) => update("quote", e.target.value)}
                    />
                  </label>
                  <label>
                    Interpretation
                    <select
                      value={draft.terms.effect}
                      onChange={(e) => term("effect", e.target.value)}
                    >
                      <option value="grant">Grant</option>
                      <option value="exclude">Explicit exclusion</option>
                      <option value="unclear">Ambiguous</option>
                    </select>
                  </label>
                  <div className="two">
                    {[
                      ["territories", "Licensed territories"],
                      ["channels", "Licensed channels"],
                      ["uses", "Licensed uses"],
                    ].map(([k, l]) => (
                      <label key={k}>
                        {l}
                        <input
                          required
                          placeholder="Separate with commas"
                          defaultValue={draft.terms[k].join(", ")}
                          key={draft.id}
                          onChange={(e) => term(k, csv(e.target.value))}
                        />
                      </label>
                    ))}
                    {["start", "end"].map((k) => (
                      <label key={k}>
                        {k === "start" ? "Valid from" : "Valid until"}
                        <input
                          type="date"
                          value={draft.terms[k] || ""}
                          onChange={(e) => term(k, e.target.value || null)}
                        />
                      </label>
                    ))}
                    <label>
                      Maximum days
                      <input
                        type="number"
                        min="1"
                        value={draft.terms.days ?? ""}
                        onChange={(e) =>
                          term(
                            "days",
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                      />
                    </label>
                  </div>
                  <p className="hint">
                    Use * for an expressly unrestricted dimension. Leave dates
                    or days empty only when the reviewed grant has no such
                    limit. Mark unresolved language ambiguous.
                  </p>
                  <label>
                    Obligation or condition
                    <input
                      value={draft.terms.obligation}
                      onChange={(e) => term("obligation", e.target.value)}
                    />
                  </label>
                  {activeEvidence(state, draft.key).map((r) => (
                    <label className="inline" key={r.id}>
                      <input
                        type="checkbox"
                        checked={draft.supersedes.includes(r.id)}
                        onChange={(e) =>
                          update(
                            "supersedes",
                            e.target.checked
                              ? [...draft.supersedes, r.id]
                              : draft.supersedes.filter((x) => x !== r.id),
                          )
                        }
                      />
                      This amendment supersedes {r.title}
                    </label>
                  ))}
                  <button disabled={busy}>Preview exact disclosure</button>
                </form>
              )}
              {preview && (
                <Modal title="What leaves this device" close={() => P(null)}>
                  <div className="eyebrow">
                    Reviewed disclosure / {preview.key}
                  </div>
                  <h3>{preview.title}</h3>
                  <blockquote className="quote-preview">
                    {preview.quote}
                  </blockquote>
                  <p>
                    {preview.reference} · {preview.sourceFile}
                  </p>
                  <dl>
                    <dt>Territories</dt>
                    <dd>{preview.terms.territories.join(", ")}</dd>
                    <dt>Uses</dt>
                    <dd>{preview.terms.uses.join(", ")}</dd>
                    <dt>Channels</dt>
                    <dd>{preview.terms.channels.join(", ")}</dd>
                    <dt>Period</dt>
                    <dd>
                      {preview.terms.start || "Open"} to{" "}
                      {preview.terms.end || "open"}
                    </dd>
                    <dt>Replaces</dt>
                    <dd>{preview.supersedes.join(", ") || "New evidence"}</dd>
                  </dl>
                  <details>
                    <summary>Exact shared record</summary>
                    <pre>{JSON.stringify(preview, null, 2)}</pre>
                  </details>
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={!allowed || busy}
                      onClick={() =>
                        run(async () => {
                          await share(preview);
                          F(null);
                          P(null);
                          notify("Reviewed disclosure shared");
                        })
                      }
                    >
                      Verify and share
                    </button>
                    <button onClick={() => P(null)}>Reject disclosure</button>
                  </div>
                  {!allowed && (
                    <p>Sign in as producer or rights reviewer to share.</p>
                  )}
                </Modal>
              )}
            </>
          )}
          {err && (
            <p role="alert" className="error">
              {err}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
