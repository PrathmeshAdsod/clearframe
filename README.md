# Clearframe

**Can we release this cut?** A photograph cleared for a website in one country may need a new licence for a paid campaign abroad. Clearframe helps creative teams check a proposed release against its exact assets, intended use, channels, territories and dates. Reviewers can trace each signed version back to the clauses that supported the decision.

[Open the release studio](https://clearframe-motion-2026.web.app) · [Watch the 2:17 demo](https://youtu.be/DLaz_21l_jQ) · [Devpost entry](https://devpost.com/software/clearframe-ywj74f) · [Run locally](#run-locally) · [Judge walkthrough](docs/JUDGING.md)

![The release center for the fictional Motion 2027 campaign shows a signed V5 with 25 declared asset permissions satisfied and an exportable manifest.](docs/media/signed-release.jpg)

## Who Clearframe is for

| Ideal customer | When they need a decision | What they can do in Clearframe |
| --- | --- | --- |
| Creative agency | A client wants to reuse an approved campaign in another market or buy paid media. | The marketing lead revises the brief. The producer sees which permissions need review and can share the relevant clauses with the team. |
| Production house or post-production studio | An editor replaces a photograph, performance or soundtrack while finishing a cut. | The editor declares the replacement's dependencies. The rights reviewer can trace its supporting evidence and sign the exact version delivered. |
| In-house brand or marketing team | A regional team wants to extend a campaign beyond its original end date. | The team checks the new dates against recorded grants and can export the decision while retaining the earlier approval. |

## Try Clearframe

**Bring your own campaign.** Choose **Create workspace**, register with email and password, and name the workspace. Use **New campaign** to set your release scope. Under **Team**, invite a colleague with an assigned role. The editor can upload a creative file and list its required permissions. A producer or reviewer can import a supporting agreement into their private vault and share a verified clause. Shared assets and campaign history follow the account across browsers. The original agreement stays in the browser where its contributor imported it.

**Explore immediately.** Choose **Explore sample workspace** for an isolated copy of three fictional campaigns. You can change their scope, replace an asset, review amendments, or create another campaign. Both entry points use the same release engine. [Hosted application](https://clearframe-motion-2026.web.app)

## Follow one campaign from brief to signed release

The film follows Motion 2027 as a worked example. The original sign-off covered 30 days of organic marketing in India. A revised brief adds paid ads, France and Germany, and a 181-day run.

| Collaborator | What they change | Why it matters |
| --- | --- | --- |
| Marketing lead | Updates the territories, intended use and dates | The revised version exposes three permissions that need review. |
| Producer | Verifies the paid-music amendment and shares its clause | Teammates see the usage terms. The private settlement stays in the vault. |
| Editor | Replaces the India-only courtyard photograph | The new version uses the replacement file and its declared permissions. |
| Rights reviewer | Checks the 200-day talent extension and signs V5 | The export records the new decision. The signed India-only V1 remains available. |

![Recorded scope edit and comparison between the signed first version and the revised campaign.](docs/media/scope-change.gif)

The **Still** sample exercises contradictory photography evidence. **Horizon** exercises a location-image substitution. At [1:53 in the demo](https://youtu.be/DLaz_21l_jQ?t=113), a studio starts a new campaign and an invited editor contributes an asset from another browser.

## How private and shared review work

![The original agreement stays in the contributor's browser. A human chooses the disclosure, cloud Gemini compares shared evidence, and the rights reviewer signs the version.](docs/media/hybrid-review.png)

| Stage | Input | Output |
| --- | --- | --- |
| Private extraction | A selected passage from a local text or selectable-text PDF agreement | Firebase AI Logic runs on-device. The contributor sees a candidate clause and editable terms. |
| Human disclosure | The proposed fields and original wording | The contributor verifies a literal quotation, previews the exact disclosure and chooses whether to share it. |
| Cloud reconciliation | Shared clauses, asset dependencies, release scope and checks | Gemini returns an advisory comparison. Contributors can inspect the input and the returned inference source. |

A separate briefing can prefer the local model when processing already-shared scope and status. The private agreement has its own device-only route. [Architecture and privacy boundary](docs/ARCHITECTURE.md) · [Firebase runtime calls](src/ai.js)

## How a version becomes ready for sign-off

Clearframe evaluates each declared asset permission against the requested use, territories, channels, dates, duration caps and recorded obligations. Missing or conflicting evidence can block a release. Changed scope, creative files or reviewed terms require a new decision. Once all declared permissions pass, the rights reviewer can sign and export a JSON manifest with that version's scope, assets, reviewer and source excerpts. The team remains responsible for identifying the relevant dependencies. [Release evaluator](src/domain.js)

## Run locally

The commands below use PowerShell. Install Node.js 24.12 or later with npm, desktop Google Chrome, and Java 21 or later for the Firestore emulator. The local app uses Firebase Authentication and Firestore emulators. You can create accounts, collaborate, and review agreements manually without a cloud project.

~~~powershell
git clone https://github.com/PrathmeshAdsod/clearframe.git
cd clearframe
npm ci --legacy-peer-deps
npm install --global firebase-tools@15.19.0
$env:VITE_EMULATORS = "1"
firebase emulators:start --only "auth,firestore" --project demo-clearframe
~~~

In a second terminal in the same directory, set the same environment variable and start Vite.

~~~powershell
$env:VITE_EMULATORS = "1"
npm run dev -- --port 5173
~~~

Open the URL printed by Vite. The development build supports manual review, real emulator collaboration, and local inference on a compatible device. Cloud Gemini requires a registered project and App Check. The hosted app provides both.

## Test and verify the implementation

~~~powershell
npm test
npm run test:rules
~~~

The rules command starts its own Firestore emulator. If the development emulators are already running, use `node --test tests/rules.test.mjs`. With Vite and both emulators running, use `npm run test:e2e`. To test a dedicated hosted studio, set `CLEARFRAME_URL` to its HTTPS origin before running Playwright. Every new browser context creates separate workspace data.

The release audit passed 12 domain tests, three Firestore Rules tests and 12 browser scenarios. Separate hosted runs exercised real device and cloud inference, a new team-owned campaign, and the signed manifest export. [Verification record and reproduction instructions](docs/VERIFICATION.md)

## Deploy your own workspace

1. Create a new Firebase project and register a Web app. Firebase Hosting supplies its Web configuration at runtime through its reserved initialization endpoint. Change the project alias in `.firebaserc`.
2. Create a Firestore database. Run `firebase init ailogic --project YOUR_PROJECT` and select the registered Web app. Choose the Gemini Developer API. Register a reCAPTCHA Enterprise score key for your hosting domains in Firebase App Check.
3. Set `VITE_APP_CHECK_SITE_KEY` to that public site key. Set `VITE_EMULATORS` to `0`. Firebase automatically enforces App Check for AI Logic in new projects. Verify enforcement in the Firebase console before inviting users.
4. Run `npm run build`, then `firebase deploy --only "auth,firestore:rules,remoteconfig,hosting" --project YOUR_PROJECT`. Clearframe uses permissioned Firestore chunks for small shared creative uploads, so deployment requires no additional storage bucket. The upload limit is 8 MiB per file.
5. Open the deployed origin in a fresh Chrome profile, launch a workspace, and follow the verification guide. The build includes a service worker for the app shell, sample files, and PDF worker.

For a separately managed Firebase browser key, place the public Web SDK configuration in the ignored file `.work/hosting-web-config.json` and set `VITE_FIREBASE_CONFIG_PATH=/runtime/firebase.json` before building. The build accepts only Web SDK fields. The hosted Clearframe deployment restricts its key to its two Firebase Hosting domains and the services used by the studio.

## Browser requirements and known limitations

Private AI extraction requires desktop Chrome with a supported local model. The first model download needs connectivity. When it is unavailable, a contributor can review an agreement manually. PDF import requires selectable text. Creative uploads are limited to 8 MiB per file. Clearing browser storage removes that browser’s private vault. See the measured extraction results for examples of fields a reviewer needed to correct. [Browser setup](docs/JUDGING.md) · [Measured model behavior](docs/VERIFICATION.md#extraction-quality)

## What comes next

The proposed pilot asks producers and rights reviewers to bring a real reuse request. We want to measure how quickly they reach a decision, which extracted fields they correct, and whether a colleague can reconstruct the approval from its manifest. The first planned feature is an expiry alert that points the producer to the affected campaign versions and the evidence due for renewal.

## Source map, assets and license

For a code walkthrough, start with [rights and release checks](src/domain.js), [private source ingestion](src/vault.js), [Firebase AI Logic calls](src/ai.js), [campaign transactions](src/store.js), and [Firestore permissions](firestore.rules).

The original campaign film, photographs, soundtrack, agreements and briefs are in [public/samples](public/samples). The photo contact sheet was generated for this project. The original synthesized score and campaign edit can be rebuilt with Python, Pillow and FFmpeg using `python scripts/render-campaign.py`. Run `node scripts/build-fixtures.mjs` to reproduce the fictional agreements and their source hashes.

Code and original project materials are released under [Apache 2.0](LICENSE). Dependency and font notices are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
