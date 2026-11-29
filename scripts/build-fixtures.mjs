import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const out = "public/samples";
await mkdir(out, { recursive: true });
const hash = (x) => createHash("sha256").update(x).digest("hex");
const broad = {
  territories: ["*"],
  uses: ["*"],
  channels: ["*"],
  start: "2027-01-01",
  end: "2027-12-31",
  days: null,
  effect: "grant",
  obligation: "",
};
const scope = {
  territories: ["India"],
  channels: ["Website", "Social media"],
  uses: ["Organic marketing"],
  start: "2027-01-01",
  end: "2027-01-30",
};
const rights = [];
const files = {};
async function agreement(
  id,
  key,
  title,
  owner,
  quote,
  terms = {},
  supersedes = [],
) {
  const filename = id + ".txt";
  const body = [
    "CLEARFRAME / FICTIONAL TRAINING MATERIAL",
    title,
    "Agreement reference " + id.toUpperCase(),
    "Parties: " + owner + " and Northline Campaign Studio.",
    "Executed 14 December 2026 for the 2027 campaign season.",
    "",
    "1. Deliverables",
    "The contributor licenses the named contribution in the campaign master and associated approved edits.",
    "",
    "2. Media rights",
    quote,
    "",
    "3. Private settlement",
    "Internal fee: INR 48,750. Settlement contact: accounts@example.invalid. Omit this section from shared permissions.",
    "",
    "4. Reservation",
    "This instrument covers only the named contribution. Other contributors must provide their own releases.",
    supersedes.length
      ? "This restates section 2 of " +
        supersedes.join(", ") +
        ". All unrelated clauses survive."
      : "Alterations require written approval by both parties.",
    "",
    "Recorded electronically by " + owner + " and Northline Campaign Studio.",
    "",
  ].join("\n");
  await writeFile(out + "/" + filename, body);
  const record = {
    id,
    key,
    title,
    reference: "Section 2 · Media rights",
    quote,
    terms: { ...broad, ...terms },
    supersedes,
    sourceHash: hash(body),
    sourceFile: filename,
    reviewer: "Fictional reviewer · Isha Rao",
  };
  rights.push(record);
  files[id] = {
    file: filename,
    key,
    title,
    reference: record.reference,
    supersedes,
  };
}
const any =
  "Worldwide organic and paid use on all channels is granted from 1 January through 31 December 2027, without a campaign-length cap.";
await agreement(
  "talent-01",
  "Talent likeness",
  "Performance & likeness release",
  "Mira Sen",
  "Worldwide organic and paid use on all channels is granted during 2027, for a maximum of 90 consecutive days.",
  { days: 90 },
);
await agreement(
  "music-01",
  "Music synchronization",
  "Silt / soundtrack synchronization",
  "Field Tone Studio",
  "During 2027, worldwide use across all channels is licensed exclusively for organic marketing. Paid advertising is excluded.",
  { uses: ["Organic marketing"] },
);
await agreement(
  "location-01",
  "Courtyard image",
  "Courtyard architectural image licence",
  "Terraced Works",
  "Use is licensed in India only, on all channels for organic and paid marketing throughout 2027.",
  { territories: ["India"] },
);
await agreement(
  "photo-01",
  "Campaign photography",
  "Motion / photography commission",
  "Asha Malik",
  any,
);
await agreement(
  "wardrobe-01",
  "Garment design",
  "Garment and textile licence",
  "Auren Atelier",
  any,
);
await agreement(
  "film-01",
  "Film edit",
  "Motion / cut and finishing agreement",
  "Index Post",
  any,
);
await agreement(
  "landscape-01",
  "Landscape photography",
  "Dune landscape commission",
  "Sora Field",
  any,
);
await agreement(
  "graphics-01",
  "Brand artwork",
  "Campaign typography and artwork",
  "Northline Design",
  any,
);
await agreement(
  "music-02",
  "Music synchronization",
  "Silt / paid media amendment",
  "Field Tone Studio",
  "Worldwide organic marketing and paid advertising on all channels are granted from 1 January to 31 December 2027 without a duration cap.",
  {},
  ["music-01"],
);
await agreement(
  "talent-02",
  "Talent likeness",
  "Performance / extended campaign term",
  "Mira Sen",
  "Worldwide organic marketing and paid advertising on all channels are granted from 1 January to 31 December 2027, up to 200 consecutive days.",
  { days: 200 },
  ["talent-01"],
);
await agreement(
  "still-grant",
  "Still photography",
  "Object study / master licence",
  "Orla Studio",
  any,
);
await agreement(
  "still-rider",
  "Still photography",
  "Object study / distribution rider",
  "Orla Studio",
  "Paid advertising on any channel worldwide is expressly excluded during 2027.",
  { effect: "exclude", uses: ["Paid advertising"] },
);
await agreement(
  "still-amend",
  "Still photography",
  "Object study / consolidated amendment",
  "Orla Studio",
  any,
  {},
  ["still-grant", "still-rider"],
);
const baseRights = rights.slice(0, 8);
const asset = (id, name, file, kind, credit, keys) => ({
  id,
  name,
  file,
  kind,
  credit,
  keys,
});
const img = (id, name, file, credit, ...keys) =>
  asset(id, name, file, "image", credit, keys);
const portrait = img(
  "portrait",
  "Silk in motion",
  "portrait.jpg",
  "Asha Malik",
  "Campaign photography",
  "Talent likeness",
  "Garment design",
);
const courtyard = img(
  "courtyard",
  "The courtyard",
  "courtyard.jpg",
  "Terraced Works",
  "Courtyard image",
);
const dunes = img(
  "dunes",
  "Open dunes",
  "dunes.jpg",
  "Sora Field",
  "Landscape photography",
);
const garment = img(
  "jacket",
  "Pleat study",
  "jacket.jpg",
  "Auren Atelier",
  "Garment design",
  "Campaign photography",
);
const film = asset(
  "motion-film",
  "Motion / hero film",
  "motion.mp4",
  "video",
  "Index Post",
  [
    "Film edit",
    "Talent likeness",
    "Music synchronization",
    "Campaign photography",
    "Garment design",
    "Landscape photography",
    "Brand artwork",
  ],
);
const assets = [
  film,
  portrait,
  courtyard,
  garment,
  asset(
    "sound",
    "Silt / original score",
    "silt.wav",
    "audio",
    "Field Tone Studio",
    ["Music synchronization"],
  ),
  dunes,
  img(
    "detail",
    "Textile close-up",
    "textile.jpg",
    "Auren Atelier",
    "Garment design",
    "Campaign photography",
  ),
  img(
    "social",
    "Social portrait cut",
    "social.jpg",
    "Asha Malik",
    "Talent likeness",
    "Campaign photography",
    "Garment design",
  ),
  img(
    "ridge",
    "Dune ridge / panoramic",
    "ridge.jpg",
    "Sora Field",
    "Landscape photography",
  ),
  img(
    "end",
    "Motion end title",
    "end.jpg",
    "Northline Design",
    "Brand artwork",
  ),
  img(
    "sleeve",
    "Sleeve construction",
    "sleeve.jpg",
    "Auren Atelier",
    "Garment design",
    "Campaign photography",
  ),
  img(
    "wordmark",
    "Auren wordmark",
    "wordmark.jpg",
    "Northline Design",
    "Brand artwork",
  ),
];
const released = {
  actor: "Isha Rao · fictional baseline",
  role: "reviewer",
  time: Date.UTC(2026, 11, 20),
};
const state = (name, assets, evidence, settings, release) => ({
  name,
  assets,
  evidence,
  scope: settings,
  release,
  version: 1,
  attestations: [],
  notes: [],
  assignments: {},
  history: [],
});
const fixtures = {
  auren: state("Motion 2027", assets, baseRights, scope, released),
  still: state(
    "Objects in Focus",
    [
      img(
        "object",
        "Folded study",
        "jacket.jpg",
        "Orla Studio",
        "Still photography",
      ),
    ],
    rights.filter((x) => ["still-grant", "still-rider"].includes(x.id)),
    { ...scope, uses: ["Paid advertising"] },
    null,
  ),
  horizon: state(
    "Beyond the City",
    [courtyard, dunes],
    baseRights.filter((r) => ["location-01", "landscape-01"].includes(r.id)),
    { ...scope, territories: ["Germany"] },
    null,
  ),
};
const timelineTime = Date.UTC(2026, 11, 21);
const timelines = {
  still: {
    initial: state(
      "Objects in Focus",
      fixtures.still.assets,
      [rights.find((r) => r.id === "still-grant")],
      fixtures.still.scope,
      released,
    ),
    events: [
      {
        type: "evidence",
        data: rights.find((r) => r.id === "still-rider"),
        actor: "Isha Rao · fictional baseline",
        role: "reviewer",
        time: timelineTime,
      },
    ],
  },
  horizon: {
    initial: state(
      "Beyond the City",
      fixtures.horizon.assets,
      fixtures.horizon.evidence,
      scope,
      released,
    ),
    events: [
      {
        type: "scope",
        data: fixtures.horizon.scope,
        actor: "Leena Vale · fictional baseline",
        role: "manager",
        time: timelineTime,
      },
    ],
  },
};
await writeFile(
  "src/fixtures.json",
  JSON.stringify({ fixtures, files, timelines }, null, 2) + "\n",
);
for (const [id, s] of Object.entries(fixtures)) {
  await writeFile(
    out + "/" + id + "-brief.txt",
    s.name +
      " / Fictional campaign brief\n\n" +
      JSON.stringify(s.scope, null, 2) +
      "\n\nAssets\n" +
      s.assets.map((a) => a.name + " — " + a.credit).join("\n"),
  );
}
await writeFile(
  out + "/auren-change.txt",
  "AUREN / CLIENT CHANGE REQUEST 02\nExtend Motion 2027 to India, France and Germany. Add paid advertising to organic marketing. Retain website and social media. Run 1 January to 30 June 2027 inclusive. Produce a new manifest after stakeholder review.\n",
);
