import { initializeApp, getApps } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import { getAuth, signInAnonymously, connectAuthEmulator } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  collection,
  onSnapshot,
  getDoc,
  getDocs,
  query,
  orderBy,
  writeBatch,
  runTransaction,
  serverTimestamp,
  Bytes,
  connectFirestoreEmulator,
} from "firebase/firestore";
import { webConfig } from "./runtime-config.js";
import data from "./fixtures.json";
import { roles, empty, apply } from "./domain.js";
const emulated = import.meta.env.VITE_EMULATORS === "1";
const services = new Map();
export const siteKey =
  import.meta.env.VITE_APP_CHECK_SITE_KEY ||
  "6LcZ2TcuAAAAAI_Z_xp8pzaCFnBQlNHgEcXiE6kJ";
export const id = () => crypto.randomUUID();
export function service(name = "manager") {
  const config = webConfig();
  if (services.has(name)) return services.get(name);
  const appName = "clearframe-" + (emulated ? "local-" : "") + name;
  const app =
    getApps().find((a) => a.name === appName) ||
    initializeApp(
      emulated
        ? { ...config, projectId: "demo-clearframe", apiKey: "demo-api-key" }
        : config,
      appName,
    );
  if (!emulated)
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  const auth = getAuth(app),
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  if (emulated) {
    connectAuthEmulator(auth, "http://127.0.0.1:9299", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8280);
  }
  const result = { app, auth, db };
  services.set(name, result);
  return result;
}
export async function identity(name) {
  const s = service(name);
  await s.auth.authStateReady();
  if (!s.auth.currentUser) {
    try {
      await signInAnonymously(s.auth);
    } catch (error) {
      if (error.code !== "auth/network-request-failed" || !navigator.onLine)
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (!s.auth.currentUser) await signInAnonymously(s.auth);
    }
  }
  return { ...s, uid: s.auth.currentUser.uid };
}
const storageKey = "clearframe.studio." + (emulated ? "local" : "live");
export async function openStudio(fresh = false) {
  const owner = await identity("manager");
  let w = !fresh && localStorage.getItem(storageKey + "." + owner.uid);
  if (!w) {
    w = id();
    const batch = writeBatch(owner.db);
    batch.set(doc(owner.db, "studios", w), { owner: owner.uid });
    batch.set(doc(owner.db, "studios", w, "members", owner.uid), {
      role: "manager",
    });
    for (const [template, s] of Object.entries(data.fixtures))
      batch.set(doc(owner.db, "studios", w, "campaigns", template), {
        template,
        edition: 2,
        name: s.name,
        scope: s.scope,
        last: "",
        seq: 0,
      });
    await batch.commit();
    localStorage.setItem(storageKey + "." + owner.uid, w);
  }
  return { w, owner, external: false };
}
export async function joinStudio(w) {
  const owner = await identity("guest");
  const ref = doc(owner.db, "studios", w, "members", owner.uid);
  const entry = await getDoc(ref);
  if (!entry.exists())
    throw Error(
      "Ask the workspace lead to add identity " +
        owner.uid +
        " in Team, then retry.",
    );
  return { w, owner, external: true, role: entry.data().role };
}
export async function asRole(studio, role) {
  if (studio.account)
    return { ...studio.owner, account: true, role, w: studio.w };
  if (studio.external)
    return { ...studio.owner, role: studio.role, w: studio.w };
  const s = await identity(role);
  if (role !== "manager") {
    const ref = doc(studio.owner.db, "studios", studio.w, "members", s.uid);
    if (!(await getDoc(ref)).exists()) {
      const b = writeBatch(studio.owner.db);
      b.set(ref, { role });
      await b.commit();
    }
  }
  return { ...s, role, w: studio.w };
}
export async function invite(studio, uid, role) {
  if (studio.external || !roles[role] || !/^[-\w]{1,128}$/.test(uid))
    throw Error("Enter a valid teammate identity");
  const b = writeBatch(studio.owner.db);
  b.set(doc(studio.owner.db, "studios", studio.w, "members", uid), { role });
  await b.commit();
}
export const watchCampaigns = (s, fn, err) =>
  onSnapshot(
    collection(s.db, "studios", s.w, "campaigns"),
    (snap) => fn(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
    err,
  );
export function baseline(c) {
  return c.template === "blank"
    ? empty(c.name, c.scope)
    : structuredClone(data.fixtures[c.template]);
}
export function preloaded(c) {
  const t = c.edition === 2 && data.timelines[c.template];
  if (!t) return [baseline(c)];
  const result = [structuredClone(t.initial)];
  for (const cmd of t.events) result.push(apply(result.at(-1), cmd));
  return result;
}
export const watchEvents = (s, c, fn, err) => {
  let states = preloaded(c);
  const start = states.length;
  if (c.seq === 0) fn(states);
  return onSnapshot(
    query(
      collection(s.db, "studios", s.w, "campaigns", c.id, "events"),
      orderBy("seq"),
    ),
    (snap) => {
      try {
        // A partial offline cache must not present an older signed cut as current.
        const lastSequence = snap.docs.at(-1)?.get("seq") ?? 0;
        if (snap.size < c.seq || lastSequence !== snap.size) {
          fn([]);
          if (!navigator.onLine || !snap.metadata.fromCache)
            err(
              Error(
                "The complete campaign history is unavailable. Reconnect to load this version.",
              ),
            );
          return;
        }
        if (states.length - start > snap.size) states = preloaded(c);
        // A committed server timestamp can replace a pending local event.
        const affected = snap.docChanges().filter((d) => d.type === "modified");
        const first = affected.reduce(
          (n, d) => Math.min(n, d.oldIndex),
          states.length - start,
        );
        const next = states.slice(0, start + first);
        for (const d of snap.docs.slice(next.length - start)) {
          const e = d.data();
          next.push(
            apply(next.at(-1), { ...e, time: e.at?.toMillis() || e.time }),
          );
        }
        states = next;
        fn(states);
      } catch (e) {
        err(Error("Campaign history needs review: " + e.message));
      }
    },
    err,
  );
};
export async function createCampaign(s, name, scope) {
  const clean = empty(name, scope);
  const ref = doc(collection(s.db, "studios", s.w, "campaigns"));
  const b = writeBatch(s.db);
  b.set(ref, {
    name: clean.name,
    scope: clean.scope,
    template: "blank",
    seq: 0,
    last: "",
  });
  await b.commit();
  return ref.id;
}
export async function commit(s, c, state, seq, type, data) {
  const cmd = { type, data, role: s.role, actor: s.uid, time: Date.now() };
  apply(state, cmd);
  const head = doc(s.db, "studios", s.w, "campaigns", c.id),
    event = doc(collection(head, "events"));
  await runTransaction(s.db, async (t) => {
    const h = await t.get(head);
    if (h.data().seq !== seq)
      throw Error(
        "A collaborator updated this revision. Review their changes and retry.",
      );
    t.set(event, { ...cmd, seq: seq + 1, at: serverTimestamp() });
    t.update(head, { seq: seq + 1, last: event.id });
  });
}
export async function upload(s, file) {
  if (!file || !file.size || file.size > 8 * 1024 * 1024)
    throw Error("Choose a creative file up to 8 MiB");
  const key = id(),
    buf = new Uint8Array(await file.arrayBuffer()),
    size = 600000,
    total = Math.ceil(buf.length / size);
  const b = writeBatch(s.db);
  for (let i = 0; i < total; i++)
    b.set(
      doc(
        s.db,
        "studios",
        s.w,
        "media",
        key,
        "parts",
        String(i).padStart(3, "0"),
      ),
      {
        bytes: Bytes.fromUint8Array(buf.slice(i * size, (i + 1) * size)),
        type: file.type,
        total,
      },
    );
  await b.commit();
  return "upload:" + key;
}
export async function mediaUrl(s, file) {
  if (!file.startsWith("upload:")) {
    if (!/^[a-z0-9-]+\.(jpg|mp4|wav|txt|pdf)$/.test(file))
      throw Error("Invalid media reference");
    return "/samples/" + file;
  }
  const parts = await getDocs(
    query(
      collection(s.db, "studios", s.w, "media", file.slice(7), "parts"),
      orderBy("__name__"),
    ),
  );
  if (!parts.size || parts.size !== parts.docs[0].data().total)
    throw Error("Media is incomplete");
  return URL.createObjectURL(
    new Blob(
      parts.docs.map((d) => d.data().bytes.toUint8Array()),
      { type: parts.docs[0].data().type },
    ),
  );
}
