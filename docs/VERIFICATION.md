# Verification record

Tested on Windows with Chrome 158 on November 29, 2026. Automated browser runs exercise the normal user interface. Preloaded rights and signatures are labelled fictional historical records.

| Evidence | Observed result |
| --- | --- |
| Domain harness | The initial rights cover Motion V1. A six-month paid expansion to India, France and Germany exposes the model’s term, the music use restriction and the courtyard territory limit. Independent tests cover conflicts, unknown rights, inclusive dates, obligations, stale amendments and preserved historical manifests. |
| Firestore rules emulator | Non-members and unauthenticated clients cannot read protected records. A stakeholder cannot change their membership or forge a different role. Out-of-sequence and separately written events are denied. |
| Hosted AUREN journey | Separate marketing, producer, editor and reviewer sign-ins completed V1 → V5 using manual review of both amendments. The exported V5 manifest passed every asset check and V1 remained independently exportable. |
| Other browser paths | A fresh browser created a campaign, uploaded a new image and found its missing photography permission. The Still register showed conflicting evidence. The emulator also exercised a second invited browser and workspace reset. |
| Hosted offline workspace | After priming the service worker and vault, Chrome reopened the campaign and private source offline. A scope change committed after reconnection. |
| Cloud model | The fictional music amendment returned an exact source quote with `IN_CLOUD`. Separate reconciliation and hybrid-briefing requests produced persisted advisory records. |
| App Check | The configured Enterprise provider is restricted to the hosting domains. The Firebase App Check service for AI Logic reports `ENFORCED`. The AI Logic traffic filter requires a Firebase Auth credential. |
| Unsupported browser | With the optional Prompt API unavailable, private extraction failed closed. The regression test observed zero cloud inference requests and no outgoing private marker. Manual review and rejection remained available. |
| Device model qualification | The default Chrome broker selected the Nano v3 GPU component in the qualification profile. The Web SDK exposes an inference source but does not certify the model generation. See the live qualification instructions below. |

## Reproduce live inference

Use a real Firebase project, production App Check provider, and a supported desktop Chrome. The qualification command opens an isolated profile and creates an ordinary judge workspace. It records the SDK source, quote, normalized fields and the destination hostname of any cloud inference request. It never prints credentials. Chrome's component updater must be available. Playwright’s default switches disable some of Chrome's model services, so use a normal Chrome launch for device testing.

~~~powershell
$env:CLEARFRAME_CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:CLEARFRAME_PREPARE = '1'
node scripts/qualify-inference.mjs
~~~

Without `CLEARFRAME_CHROME`, the harness tests an ordinary Playwright-launched Chrome and its available fallback route. Set `CLEARFRAME_QA_PROFILE` to a dedicated test directory to retain model downloads between runs. Do not use your personal Chrome profile.

For the hosted browser suite, set `CLEARFRAME_URL` to the deployment and `CLEARFRAME_BUILT=1` to include offline reload. The local development server intentionally excludes the production service worker.
