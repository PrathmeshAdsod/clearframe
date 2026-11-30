# Clearframe

**Can we release this cut?** Clearframe helps producers, editors, marketing leads, and rights reviewers decide whether a particular campaign version can run for a specific use, territory, channel, and period. A confidential agreement stays in the contributor’s browser. The team sees the clause and conditions that contributor explicitly verifies and shares.

[Open the release studio](https://clearframe-motion-2026.web.app) · [Judge walkthrough](docs/JUDGING.md) · [Architecture](docs/ARCHITECTURE.md) · [Verification](docs/VERIFICATION.md) · [Demo and submission materials](docs/SUBMISSION.md)

![Motion 2027 release workspace](docs/screenshots/campaign.png)

## Try it

Select **Create workspace** to register with email and password, name your workspace and create your first campaign. Use **Sign in** to return from another browser. Under **Team**, the owner can create a single-use invitation with a role for a colleague. Shared campaigns, assets and verified disclosures follow the account. The original agreement stays in the private vault of the browser where it was imported. [Open Clearframe](https://clearframe-motion-2026.web.app)

For a hands-on evaluation, select **Explore sample workspace**. Each browser gets an isolated studio with three fictional campaigns and four separately authenticated sample roles. This path needs no registration. Both paths use the same release workflow. Private AI extraction needs a supported desktop Chrome and a local model download.

| Campaign | Test |
| --- | --- |
| AUREN · Motion 2027 | Expand a signed India campaign to six months of paid distribution. Resolve the talent, soundtrack, and architectural image permissions. |
| Still · Objects in Focus | Examine a master photography grant and a conflicting rider. Review the consolidated amendment against both sources. |
| Horizon · Beyond the City | Inspect the original signed scope, substitute a restricted location image, then compare decisions across versions. |

The studio also accepts new campaigns, creative media, and private text or PDF agreements. Sign-off requires every declared asset permission to pass deterministic checks. AI findings remain advisory. The final manifest includes the exact version, scope, file references, reviewer identity, and source excerpts.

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

For a code walkthrough, start with [rights and release checks](src/domain.js), [private source ingestion](src/vault.js), [Firebase AI Logic calls](src/ai.js), [campaign transactions](src/store.js), and [Firestore permissions](firestore.rules).

## Test

~~~powershell
npm test
npm run test:rules
~~~

The rules command starts its own Firestore emulator. If the development emulators are already running, use `node --test tests/rules.test.mjs`. With Vite and both emulators running, use `npm run test:e2e`. To test a dedicated hosted studio, set `CLEARFRAME_URL` to its HTTPS origin before running Playwright. Every new browser context creates separate workspace data.

## Deploy your own studio

1. Create a new Firebase project and register a Web app. Firebase Hosting supplies its Web configuration at runtime through its reserved initialization endpoint. Change the project alias in `.firebaserc`.
2. Create a Firestore database. Run `firebase init ailogic --project YOUR_PROJECT` and select the registered Web app. Choose the Gemini Developer API. Register a reCAPTCHA Enterprise score key for your hosting domains in Firebase App Check.
3. Set `VITE_APP_CHECK_SITE_KEY` to that public site key. Set `VITE_EMULATORS` to `0`. Firebase automatically enforces App Check for AI Logic in new projects. Verify enforcement in the Firebase console before inviting users.
4. Run `npm run build`, then `firebase deploy --only "auth,firestore:rules,remoteconfig,hosting" --project YOUR_PROJECT`. Clearframe uses permissioned Firestore chunks for small shared creative uploads, so deployment requires no additional storage bucket. The upload limit is 8 MiB per file.
5. Open the deployed origin in a fresh Chrome profile, launch a workspace, and follow the verification guide. The build includes a service worker for the app shell, sample files, and PDF worker.

For a separately managed Firebase browser key, place the public Web SDK configuration in the ignored file `.work/hosting-web-config.json` and set `VITE_FIREBASE_CONFIG_PATH=/runtime/firebase.json` before building. The build accepts only Web SDK fields. The hosted Clearframe deployment restricts its key to its two Firebase Hosting domains and the services used by the studio.

## Source and assets

The original campaign film, photographs, soundtrack, agreements and briefs are in [public/samples](public/samples). The photo contact sheet was generated for this project. The original synthesized score and campaign edit can be rebuilt with Python, Pillow and FFmpeg using `python scripts/render-campaign.py`. Run `node scripts/build-fixtures.mjs` to reproduce the fictional agreements and their source hashes.

Code and original project materials are released under [Apache 2.0](LICENSE). Dependency and font notices are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
