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
