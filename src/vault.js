import { evidenceSchema } from "./domain.js";
import sample from "./fixtures.json";
const database = () =>
  new Promise((ok, fail) => {
    const r = indexedDB.open("clearframe.private-vault", 2);
    r.onupgradeneeded = () => {
      const documents = r.result.objectStoreNames.contains("documents")
        ? r.transaction.objectStore("documents")
        : r.result.createObjectStore("documents", { keyPath: "id" });
      if (!documents.indexNames.contains("owner"))
        documents.createIndex("owner", "owner");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
async function access(mode, fn) {
  const db = await database();
  return new Promise((ok, fail) => {
    const tx = db.transaction("documents", mode),
      req = fn(tx.objectStore("documents"));
    tx.oncomplete = () => {
      db.close();
      ok(req.result);
    };
    tx.onerror = () => {
      db.close();
      fail(tx.error);
    };
    tx.onabort = () => {
      db.close();
      fail(tx.error);
    };
  });
}
export async function listPrivate(owner) {
  return access("readonly", (s) => s.index("owner").getAll(owner));
}
export const savePrivate = (d) => access("readwrite", (s) => s.put(d));
export const removePrivate = (id) => access("readwrite", (s) => s.delete(id));
export const digest = async (bytes) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
export async function sampleFile(key) {
  const entry = sample.files[key];
  if (!entry) throw Error("Unknown fictional source");
  const res = await fetch("/samples/" + entry.file);
  if (!res.ok) throw Error("Cannot load sample agreement");
  return new File([await res.blob()], entry.file, { type: "text/plain" });
}
export async function ingest(file, owner, sampleId = null) {
  if (!file || file.size > 8 * 1024 * 1024)
    throw Error("Choose a PDF or text agreement under 8 MiB");
  const bytes = await file.arrayBuffer(),
    hash = await digest(bytes);
  let body;
  if (file.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    const task = await pdf.getDocument({
      data: new Uint8Array(bytes.slice(0)),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise;
    try {
      const pages = [];
      for (let i = 1; i <= task.numPages; i++) {
        const page = await task.getPage(i);
        const t = await page.getTextContent();
        pages.push(
          "[Page " +
            i +
            "]\n" +
            t.items.map((x) => x.str + (x.hasEOL ? "\n" : " ")).join(""),
        );
      }
      body = pages.join("\n\n");
    } finally {
      await task.destroy();
    }
  } else if (/\.(txt|md)$/i.test(file.name)) {
    body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } else throw Error("Use a selectable-text PDF, TXT or Markdown agreement");
  if (!body.trim() || !body.replace(/\[Page \d+\]/g, "").trim())
    throw Error(
      "No selectable text found. Transcribe the relevant clause into a text file for private review.",
    );
  const doc = {
    id: owner + "|" + hash,
    owner,
    hash,
    body,
    fileName: file.name,
    sampleId,
  };
  await savePrivate(doc);
  return doc;
}
export function disclosure(doc, draft, actor) {
  if (!doc.body.includes(draft.quote) || !draft.quote.trim())
    throw Error(
      "The shared excerpt must be an exact quotation from this source",
    );
  return evidenceSchema.parse({
    id: draft.id,
    key: draft.key,
    title: draft.title,
    reference: draft.reference,
    quote: draft.quote,
    terms: draft.terms,
    supersedes: draft.supersedes,
    sourceHash: doc.hash,
    sourceFile: draft.sourceFile,
    reviewer: actor,
  });
}
