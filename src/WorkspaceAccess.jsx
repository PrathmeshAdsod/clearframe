import React, { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { Landing } from "./Landing.jsx";
import { roles } from "./domain.js";
import { openStudio, joinStudio } from "./store.js";
import {
  accountService,
  watchWorkspaces,
  createWorkspace,
  openAccountWorkspace,
  invitationDetails,
  createInvitation,
  watchMembers,
} from "./accounts.js";

const authMessages = {
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/email-already-in-use":
    "An account already uses this email. Sign in or reset your password.",
  "auth/weak-password": "Choose a longer password.",
  "auth/too-many-requests":
    "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "Check your connection and try again.",
};
function readableError(error) {
  return authMessages[error.code] || error.message;
}
function AccountForm({ mode, change, busy, run, error }) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [sent, setSent] = useState(false);
  const signup = mode === "signup",
    reset = mode === "reset";
  async function submit(event) {
    event.preventDefault();
    await run(async () => {
      const auth = accountService().auth;
      if (reset) {
        await sendPasswordResetEmail(auth, email.trim());
        setSent(true);
      } else if (signup)
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
    });
  }
  return (
    <main id="main-content" className="account-page">
      <h1>
        {reset
          ? "Reset your password"
          : signup
            ? "Create your account"
            : "Sign in"}
      </h1>
      <p>
        {reset
          ? "Enter the email you use for Clearframe."
          : signup
            ? "Use your email to create or join a campaign workspace."
            : "Return to your campaign workspaces."}
      </p>
      {sent ? (
        <p role="status">
          If this email has an account, a password reset link is on its way.
        </p>
      ) : (
        <form className="account-form" onSubmit={submit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {!reset && (
            <label>
              Password
              <input
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {signup && <small>Use at least eight characters.</small>}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {reset ? "Send reset link" : signup ? "Create account" : "Sign in"}
          </button>
        </form>
      )}
      <div className="actions account-links">
        <button
          className="textbtn"
          disabled={busy}
          onClick={() => change(signup || reset ? "signin" : "signup")}
        >
          {signup || reset ? "Back to sign in" : "Create an account"}
        </button>
        {!signup && !reset && (
          <button
            className="textbtn"
            disabled={busy}
            onClick={() => change("reset")}
          >
            Forgot password?
          </button>
        )}
      </div>
    </main>
  );
}
function Directory({ user, run, busy, error, open, sample }) {
  const [items, setItems] = useState(null),
    [failure, setFailure] = useState(""),
    [adding, setAdding] = useState(false),
    [name, setName] = useState("");
  useEffect(
    () =>
      watchWorkspaces(user.uid, setItems, (e) => setFailure(readableError(e))),
    [user.uid],
  );
  return (
    <main id="main-content" className="directory">
      <div className="sectionhead">
        <div>
          <h1>Your workspaces</h1>
          <p>{user.email}</p>
        </div>
        {items?.length > 0 && (
          <button onClick={() => setAdding(!adding)}>
            {adding ? "Cancel" : "New workspace"}
          </button>
        )}
      </div>
      {(failure || error) && (
        <p className="error" role="alert">
          {failure || error}
        </p>
      )}
      {!items && !failure && <p role="status">Loading your workspaces…</p>}
      {items?.map((item) => (
        <button
          className="record"
          key={item.w}
          disabled={busy}
          onClick={() =>
            run(async () => open(await openAccountWorkspace(item.w)))
          }
        >
          <b>{item.name}</b>
          <span aria-hidden="true">→</span>
        </button>
      ))}
      {(items?.length === 0 || adding) && (
        <form
          className="account-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => open(await createWorkspace(name)));
          }}
        >
          <h2>
            {items.length ? "New workspace" : "Create your first workspace"}
          </h2>
          <label>
            Workspace name
            <input
              maxLength={100}
              required
              value={name}
              placeholder="Team or studio name"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy || !name.trim()}>
            Create workspace
          </button>
        </form>
      )}
      <button
        className="textbtn account-links"
        disabled={busy}
        onClick={sample}
      >
        Explore sample workspace
      </button>
    </main>
  );
}
function AcceptInvite({ workspace, token, busy, run, error, open, cancel }) {
  const [offer, setOffer] = useState(null),
    [failure, setFailure] = useState("");
  useEffect(() => {
    let live = true;
    invitationDetails(workspace, token)
      .then((x) => live && setOffer(x))
      .catch((e) => live && setFailure(readableError(e)));
    return () => {
      live = false;
    };
  }, [workspace, token]);
  return (
    <main id="main-content" className="account-page">
      <h1>{offer?.name || "Workspace invitation"}</h1>
      {offer && (
        <p>
          {offer.joined
            ? "You already belong to this workspace."
            : "You have been invited as " +
              roles[offer.role] +
              ". Your email will be visible to your team."}
        </p>
      )}
      {!offer && !failure && <p role="status">Checking invitation…</p>}
      {(failure || error) && (
        <p role="alert" className="error">
          {failure || error}
        </p>
      )}
      <div className="actions">
        {offer && (
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run(async () =>
                open(await openAccountWorkspace(workspace, token)),
              )
            }
          >
            {offer.joined ? "Open workspace" : "Accept invitation"}
          </button>
        )}
        <button className="textbtn" disabled={busy} onClick={cancel}>
          My workspaces
        </button>
      </div>
    </main>
  );
}

export function WorkspaceAccess({ Studio }) {
  const [user, setUser] = useState(undefined),
    [active, setActive] = useState(null),
    [mode, setMode] = useState("home"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [link, setLink] = useState(() =>
    new URLSearchParams(location.search).get("join"),
  );
  const teamInvite = Boolean(link?.startsWith("team-"));
  const token = new URLSearchParams(location.hash.slice(1)).get("invite");
  useEffect(() => {
    const target = new URLSearchParams(location.search).get("workspace");
    if (!user || !target?.startsWith("team-") || link) return;
    let live = true;
    openAccountWorkspace(target)
      .then((s) => {
        if (
          live &&
          new URLSearchParams(location.search).get("workspace") === target
        )
          setActive(s);
      })
      .catch((e) => {
        if (live) setError(readableError(e));
      });
    return () => {
      live = false;
    };
  }, [user, link]);
  useEffect(
    () =>
      onAuthStateChanged(accountService().auth, (u) => {
        setUser(u);
        setActive((current) =>
          current?.account && current.owner.uid !== u?.uid ? null : current,
        );
        setError("");
        setMode("home");
      }),
    [],
  );
  function change(value) {
    setError("");
    setMode(value);
  }
  async function run(work) {
    setError("");
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  function clearInvitation() {
    if (link) {
      history.replaceState(null, "", location.pathname);
      setLink(null);
    }
  }
  function home() {
    clearInvitation();
    history.replaceState(null, "", location.pathname);
    setActive(null);
    change("home");
  }
  function openAccount(s) {
    clearInvitation();
    history.replaceState(
      null,
      "",
      location.pathname + "?workspace=" + encodeURIComponent(s.w),
    );
    setActive(s);
  }
  const sample = () =>
    run(async () =>
      setActive(
        link && !teamInvite ? await joinStudio(link) : await openStudio(),
      ),
    );
  if (active && (!active.account || active.owner.uid === user?.uid))
    return <Studio key={active.w} initialStudio={active} leave={home} />;
  const legacyInvite = Boolean(link && !teamInvite);
  const hub = user && !legacyInvite;
  const form = !user && ["signin", "signup", "reset"].includes(mode);
  return (
    <>
      <header className="topbar">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <button className="brand brand-home" onClick={home}>
          Clearframe
        </button>
        <span className="headrule" aria-hidden="true" />
        <span className="studio-name">Campaign release studio</span>
        <div className="flex" />
        {hub ? (
          <button
            className="textbtn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await signOut(accountService().auth);
                home();
              })
            }
          >
            Sign out
          </button>
        ) : (
          !legacyInvite &&
          !form && (
            <button
              className="textbtn"
              disabled={busy || user === undefined}
              onClick={() => change("signin")}
            >
              Sign in
            </button>
          )
        )}
      </header>
      {hub ? (
        teamInvite ? (
          <AcceptInvite
            workspace={link}
            token={token}
            busy={busy}
            run={run}
            error={error}
            open={openAccount}
            cancel={home}
          />
        ) : (
          <Directory
            key={user.uid}
            user={user}
            run={run}
            busy={busy}
            error={error}
            open={openAccount}
            sample={sample}
          />
        )
      ) : form ? (
        <AccountForm
          key={mode}
          mode={mode}
          change={change}
          busy={busy}
          run={run}
          error={error}
        />
      ) : (
        <Landing
          invite={Boolean(link)}
          accountInvite={teamInvite}
          busy={busy || user === undefined}
          error={error}
          enter={sample}
          create={() => change("signup")}
          signIn={() => change("signin")}
        />
      )}
    </>
  );
}

export function AccountTeam({ studio }) {
  const [members, setMembers] = useState([]),
    [role, setRole] = useState("editor"),
    [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false);
  useEffect(
    () => watchMembers(studio, setMembers, (e) => setError(readableError(e))),
    [studio],
  );
  return (
    <>
      <p>{studio.name}</p>
      {members.map((m) => (
        <div className="teamrow" key={m.uid}>
          <b>{m.email}</b>
          <span>{roles[m.role]}</span>
        </div>
      ))}
      {!studio.external && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            setUrl("");
            setCopied(false);
            try {
              setUrl(await createInvitation(studio, role));
            } catch (e) {
              setError(readableError(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>Invite a teammate</h3>
          <p>
            Send the link to one teammate. It can be accepted once within seven
            days.
          </p>
          <label>
            Teammate role
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setUrl("");
              }}
            >
              {Object.entries(roles).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button disabled={busy}>Create invitation link</button>
        </form>
      )}
      {url && (
        <div>
          <label>
            Invitation link
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
              } catch {
                setError("Select the invitation link above and copy it.");
              }
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </>
  );
}
