import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { service, id } from "./store.js";

export const accountService = () => service("account");

function accountSession() {
  const s = accountService();
  const user = s.auth.currentUser;
  if (!user || user.isAnonymous)
    throw Error("Sign in to your Clearframe account.");
  return { ...s, uid: user.uid, email: user.email };
}
const directory = (s, w) => doc(s.db, "accounts", s.uid, "workspaces", w);
const member = (s, w) => doc(s.db, "studios", w, "members", s.uid);
const studio = (owner, w, name, role, external) => ({
  account: true,
  owner,
  w,
  name,
  role,
  external,
});

export function watchWorkspaces(uid, receive, failed) {
  const { db } = accountService();
  return onSnapshot(
    collection(db, "accounts", uid, "workspaces"),
    (snapshot) =>
      receive(
        snapshot.docs
          .map((item) => ({ w: item.id, name: item.data().name }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ),
    failed,
  );
}
export async function createWorkspace(value) {
  const name = value.trim();
  if (!name || name.length > 100)
    throw Error("Enter a workspace name of up to 100 characters.");
  const s = accountSession(),
    w = "team-" + id();
  const batch = writeBatch(s.db);
  batch.set(doc(s.db, "studios", w), { owner: s.uid, name });
  batch.set(member(s, w), { role: "manager", email: s.email });
  batch.set(directory(s, w), { name });
  await batch.commit();
  return studio(s, w, name, "manager", false);
}
export async function openAccountWorkspace(w, token) {
  const s = accountSession();
  const membership = await getDoc(member(s, w));
  if (!membership.exists()) {
    if (!token) throw Error("Ask the workspace owner for an invitation link.");
    const invitation = doc(s.db, "studios", w, "invites", token);
    await runTransaction(s.db, async (tx) => {
      const alreadyJoined = await tx.get(member(s, w));
      if (alreadyJoined.exists()) return;
      const result = await tx.get(invitation);
      const offer = availableInvitation(result);
      tx.update(invitation, { usedBy: s.uid });
      tx.set(member(s, w), {
        role: offer.role,
        email: s.email,
        invitation: token,
      });
      tx.set(directory(s, w), { name: offer.name });
    });
  }
  const root = (await getDoc(doc(s.db, "studios", w))).data();
  const record = membership.exists() ? membership : await getDoc(member(s, w));
  return studio(s, w, root.name, record.data().role, root.owner !== s.uid);
}
export async function changeWorkingRole(s, role) {
  await updateDoc(member(s.owner, s.w), { role });
}
export function watchWorkingRole(s, receive, failed) {
  return onSnapshot(
    member(s.owner, s.w),
    (snapshot) => {
      if (snapshot.exists()) receive(snapshot.data().role);
    },
    failed,
  );
}
export async function createInvitation(s, role) {
  const token = id();
  await setDoc(doc(s.owner.db, "studios", s.w, "invites", token), {
    role,
    name: s.name,
    createdAt: serverTimestamp(),
    usedBy: "",
  });
  const url = new URL("/", location.origin);
  url.searchParams.set("join", s.w);
  url.hash = new URLSearchParams({ invite: token }).toString();
  return url.href;
}
export async function invitationDetails(w, token) {
  const s = accountSession();
  if ((await getDoc(member(s, w))).exists()) return { joined: true };
  if (!token) throw Error("Ask the workspace owner for an invitation link.");
  const offer = availableInvitation(
    await getDoc(doc(s.db, "studios", w, "invites", token)),
  );
  return { name: offer.name, role: offer.role };
}
function availableInvitation(snapshot) {
  const offer = snapshot.data();
  if (
    !offer ||
    offer.usedBy ||
    Date.now() >= offer.createdAt.toMillis() + 7 * 86400000
  )
    throw Error(
      "This invitation has expired or has already been used. Ask the workspace owner for a new link.",
    );
  return offer;
}
export function watchMembers(s, receive, failed) {
  return onSnapshot(
    collection(s.owner.db, "studios", s.w, "members"),
    (snapshot) =>
      receive(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))),
    failed,
  );
}
