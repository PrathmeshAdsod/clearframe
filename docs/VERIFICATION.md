# Verification record

Tested on Windows with Chrome 158 on November 29 and 30, 2026. Automated browser runs exercise the normal user interface. Preloaded rights and signatures are labelled fictional historical records.

The November 30 release audit passed twelve domain tests and three Firestore Rules tests. A fresh public clone installed its locked dependencies and built without private configuration. After applying the release fixes, all twelve browser tests passed against its production build with the local emulators. All twelve scenarios also passed on Firebase Hosting. One hosted PDF test retried after Chrome reported a connection reset during navigation. It then passed both the retry and a separate run. The suite includes a complete account-based campaign, offline reload and recovery from a dropped initial sample sign-in request. A separate recording used the actual local model and the deployed Firebase project.

| Evidence | Observed result |
| --- | --- |
| Product entry and navigation | The [landing page](screenshots/landing.png) offers account registration, sign-in, and immediate access to an isolated sample workspace. The public landing, sign-in and registration views fit 320, 390, 768 and 1440 pixel widths. The same four sizes passed the five-tab studio check. In the [expanded campaign](screenshots/expansion.png), Review evidence opened the three affected permissions. |
| Hosted team accounts | An owner registered, created an empty workspace and campaign, and invited an editor in a second browser. The editor uploaded a shared photograph. A third account could not reuse the invitation. The owner signed in from the second browser, reloaded the workspace and saw the photograph. The original agreement was available only in the owner’s first browser. From there the owner reviewed the clause, signed V3, and exported a manifest with their account UID and the shared clause. The private fee reference was absent. |
| Password recovery | The Firebase Auth emulator issued a reset code for the test account. After redemption, the user signed in with the new password. Real email delivery was outside this test. |
| Domain harness | The initial rights cover Motion V1. A six-month paid expansion to India, France and Germany exposes the performer’s term, the music use restriction and the courtyard territory limit. Independent tests cover conflicts, unknown rights, inclusive dates, obligations, stale amendments and preserved historical manifests. A worldwide grant applied to an unspecified requested territory now requires clarification before sign-off. |
| Firestore rules emulator | Each account can read only its own workspace directory. A teammate cannot change their assigned role. An expired link and an attempt to accept a different role were denied. A valid invitation created the intended membership and directory entry atomically. Existing coverage checks membership, role and event sequencing for campaigns and media. |
| Hosted AUREN journey | Separate marketing, producer, editor and reviewer identities completed V1 → V5. The automated suite used manual review. A separate recorded run used on-device extraction for both amendments, previewed disclosures, reconciled them in the cloud, replaced the restricted image and verified the signed V5 export. V1 remained independently exportable. |
| Other hosted campaigns | The Still test superseded both conflicting photography records and reopened the historical conflict. The Horizon test replaced its restricted image, approved Germany V3 and exported the original India V1. A judge created a blank campaign, uploaded a photograph and a private agreement, shared the licensed clause and exported the signed V3. The private fee reference was absent from the export. Separate tests covered PDF page anchors, an invited second browser, vault isolation, disclosure rejection and reset. |
| Hosted offline workspace | After priming the service worker and vault, Chrome reopened the campaign and private source offline. A scope change committed after reconnection. |
| Cloud model and hybrid briefing | The fictional music amendment returned an exact source quote with `IN_CLOUD`. Cloud reconciliation produced a persisted advisory. Separate live runs of the shared briefing returned `ON_DEVICE` with the local model installed and `IN_CLOUD` in a browser without the model. |
| App Check | The configured Enterprise provider is restricted to the hosting domains. The Firebase App Check service for AI Logic reports `ENFORCED`. The AI Logic traffic filter requires a Firebase Auth credential. |
| Unsupported browser | With the optional Prompt API unavailable, private extraction failed closed. The regression test observed zero cloud inference requests and no outgoing private marker. Manual review and rejection remained available. |
| Local and offline extraction | Chrome's default broker selected the installed `v3Nano` component. The Firebase SDK reported `ON_DEVICE` for the music amendment both online and offline, with zero cloud inference requests in each run. In offline mode a separate, newly uploaded fictional clause returned the matching source excerpt, Canada, Website, Organic marketing, the March 1–31, 2028 interval and a grant. These are individual evaluated cases. |

## Web track model guidance

Chrome 158.0.8127.37 was also qualified with **Gemma 4 for Built-in AI** enabled in an isolated Windows profile. Chrome reported `gemma4_component` version `2026.11.3.1140` ready and `prompt_api_gemma4` available. On this profile the music amendment returned its exact rights clause, worldwide scope, organic and paid uses and 2027 dates with `ON_DEVICE`, online and offline. Each private run made zero cloud inference requests. An independent offline Canadian grant also matched its expected fields. The shared briefing returned `ON_DEVICE`, while cloud reconciliation returned `IN_CLOUD`.

The published Web track names Gemini Nano 4. Another entrant asked about an SDK-confirmed on-device result backed by Chrome’s v3 component. Devpost staff relayed Firebase’s acceptance of the supported Firebase AI Logic SDK path and suggested enabling Chrome’s **Gemma 4 for Built-in AI** flag. The SDK reports the inference source. Chrome’s model broker identifies the actual installed component. [Official rules](https://firebasehybridaihackathon.devpost.com/rules) · [Devpost discussion](https://firebasehybridaihackathon.devpost.com/forum_topics/45895-web-track-verifying-gemini-nano-4-versus-chrome-s-v3nano-component) · [Devpost staff reply](https://discord.com/channels/861966823054639134/1570510897108222113/1570522613057593617)

## Extraction quality

On November 30, the redesigned studio returned the exact music clause during both online and offline private extraction, with zero cloud inference requests. The online draft recognized the worldwide grant. The offline draft marked the territory **Unknown**, which required reviewer correction. A second, independently uploaded offline clause returned its expected Canadian territory, channel, use and dates. The same live run produced a cloud reconciliation and an on-device shared briefing.

The four independent offline agreements cover a dated Canadian grant, a German advertising exclusion, a 45-day licence and undecided publication rights. Each case compares a literal quote and six or seven fields against expectations. The default Chrome model returned four grounded quotes and matched 23 of 25 fields. It narrowed the channels in one grant and suggested uses that the undecided agreement left open.

An early Gemma 4 run rejected two of four drafts during validation. We tightened the JSON output constraint and added conservative handling for empty scope lists. An empty dimension appears as **Unknown** and an affected grant requires clarification. With that change, two consecutive Gemma 4 runs matched 25 of 25 and 24 of 25 expected fields. Both returned the literal source for every clause. In the second run the model read a 45-day cap correctly but narrowed “all channels” to Website. Both runs identified the exclusion and undecided rights. A reviewer checks the clause and fields before sharing. [Measured runs](inference-results.json) · [Case definitions](../scripts/evaluate-clauses.mjs) · [On-device review screenshot](screenshots/local-extraction.jpg)

## Reproduce live inference

Use a real Firebase project, production App Check provider, and a supported desktop Chrome. The qualification command opens an isolated profile and creates an ordinary judge workspace. It records the SDK source, quote, normalized fields and the destination hostname of any cloud inference request. It never prints credentials. Chrome's component updater must be available. Playwright’s default switches disable some of Chrome's model services, so use a normal Chrome launch for device testing.

~~~powershell
$env:CLEARFRAME_CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:CLEARFRAME_PREPARE = '1'
$env:CLEARFRAME_TEST_OFFLINE = '1'
$env:CLEARFRAME_EVALUATE_CLAUSES = '1'
node scripts/qualify-inference.mjs
~~~

Without `CLEARFRAME_CHROME`, the harness tests an ordinary Playwright-launched Chrome and its available fallback route. Set `CLEARFRAME_QA_PROFILE` to a dedicated test directory to retain model downloads between runs. Do not use your personal Chrome profile.

For the hosted browser suite, set `CLEARFRAME_URL` to the deployment and `CLEARFRAME_BUILT=1` to include offline reload. The local development server intentionally excludes the production service worker.

The optional clause evaluation imports four independently written, fictional clauses into an offline vault. It compares the resulting draft with explicit field expectations for a dated grant, a paid-media exclusion, a duration cap and undecided rights. The report records rejected drafts, individual field mismatches and whether the quoted text came from the rights clause. The evaluator never approves or shares a draft.
