import { test, before, after } from "node:test";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
  updateDoc,
  collection,
  getDocs,
} from "firebase/firestore";
import { readFile } from "node:fs/promises";
let env;
const studio = "rules-" + Date.now();
const path = "studios/" + studio;
const db = (uid) => env.authenticatedContext(uid).firestore();
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-clearframe",
    firestore: {
      host: "127.0.0.1",
      port: 8280,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    await setDoc(doc(d, path), { owner: "lead" });
    for (const [uid, role] of [
      ["lead", "manager"],
      ["maker", "editor"],
      ["review", "reviewer"],
    ])
      await setDoc(doc(d, path + "/members/" + uid), { role });
    await setDoc(doc(d, path + "/campaigns/c"), {
      name: "C",
      template: "blank",
      seq: 0,
      last: "",
      scope: {},
    });
  });
});
test("team accounts keep their directory private and invitations require the assigned role and a current link", async () => {
  const workspace = "team-" + studio;
  const root = "studios/" + workspace;
  const named = (uid) =>
    env
      .authenticatedContext(uid, {
        email: uid + "@example.invalid",
        firebase: { sign_in_provider: "password" },
      })
      .firestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const s = context.firestore();
    await setDoc(doc(s, root), { owner: "owner", name: "Team" });
    for (const [uid, role] of [
      ["owner", "manager"],
      ["colleague", "editor"],
    ])
      await setDoc(doc(s, root + "/members/" + uid), {
        role,
        email: uid + "@example.invalid",
      });
    await setDoc(doc(s, root + "/invites/expired"), {
      role: "editor",
      name: "Team",
      usedBy: "",
      createdAt: Timestamp.fromMillis(Date.now() - 8 * 86400000),
    });
    await setDoc(doc(s, root + "/invites/current"), {
      role: "editor",
      name: "Team",
      usedBy: "",
      createdAt: Timestamp.now(),
    });
  });
  const owner = named("owner"),
    colleague = named("colleague"),
    visitor = named("visitor");
  await assertSucceeds(
    updateDoc(doc(owner, root + "/members/owner"), { role: "producer" }),
  );
  await assertFails(
    updateDoc(doc(colleague, root + "/members/colleague"), {
      role: "reviewer",
    }),
  );
  await assertFails(
    getDocs(collection(visitor, "accounts", "owner", "workspaces")),
  );
  await assertFails(
    setDoc(doc(visitor, "accounts/visitor/workspaces/" + workspace), {
      name: "Team",
    }),
  );
  await assertFails(getDocs(collection(visitor, root + "/invites")));
  await assertFails(
    setDoc(doc(db("anonymous"), root + "/invites/unused"), {
      role: "editor",
      name: "Team",
      usedBy: "",
      createdAt: serverTimestamp(),
    }),
  );
  function take(token, role) {
    const batch = writeBatch(visitor);
    batch.update(doc(visitor, root + "/invites/" + token), {
      usedBy: "visitor",
    });
    batch.set(doc(visitor, root + "/members/visitor"), {
      role,
      email: "visitor@example.invalid",
      invitation: token,
    });
    batch.set(doc(visitor, "accounts/visitor/workspaces/" + workspace), {
      name: "Team",
    });
    return batch.commit();
  }
  await assertFails(take("expired", "editor"));
  await assertFails(take("current", "reviewer"));
  await assertSucceeds(take("current", "editor"));
});
after(async () => {
  await env?.cleanup();
});
test("workspace and media require membership; assigned roles are immutable", async () => {
  await assertFails(getDoc(doc(db("outsider"), path + "/campaigns/c")));
  await assertFails(
    setDoc(doc(db("maker"), path + "/members/maker"), { role: "reviewer" }),
  );
  await assertSucceeds(getDoc(doc(db("review"), path + "/campaigns/c")));
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore(),
        path + "/media/file/parts/000",
      ),
    ),
  );
});
test("event, author, role and campaign head must agree atomically", async () => {
  const event = (uid, role, type, data, withHead = true) => {
    const d = db(uid),
      b = writeBatch(d);
    b.set(doc(d, path + "/campaigns/c/events/e"), {
      seq: 1,
      role,
      actor: uid,
      type,
      data,
      time: 1,
      at: serverTimestamp(),
    });
    if (withHead)
      b.update(doc(d, path + "/campaigns/c"), { seq: 1, last: "e" });
    return b.commit();
  };
  await assertFails(event("maker", "reviewer", "release", {}));
  await assertFails(event("maker", "editor", "scope", {}));
  await assertFails(event("review", "reviewer", "release", {}, false));
  await assertFails(
    event("review", "reviewer", "evidence", { privateText: "never shared" }),
  );
  await assertSucceeds(
    event("review", "reviewer", "assign", { key: "Talent", role: "producer" }),
  );
  await assertFails(
    setDoc(doc(db("review"), path + "/campaigns/c/events/e"), { data: {} }),
  );
});
