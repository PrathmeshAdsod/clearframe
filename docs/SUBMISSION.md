# Clearframe · Web / Chrome

**Can we release this cut?** Clearframe connects the exact campaign version to the rights, evidence and person behind its release decision.

## The project

A client approves a fashion film for thirty days of organic marketing in India. The next request sounds small. Can the same film run as a paid ad in France and Germany for six months? The edit has barely changed. The permissions needed to run it have.

In an agency or an in-house brand studio, marketing sets the rollout, the editor knows which assets made the cut, and the producer holds the agreements. One agreement may contain both the clause everyone needs and a fee or settlement contact that belongs in a private file. The rights reviewer needs the source behind each decision.

Clearframe lets that team work in one versioned campaign. A contributor opens an agreement in a private browser vault, checks a proposed interpretation against the original wording, and previews the exact disclosure. The team can trace a permission back to the excerpt, scope, source fingerprint and reviewer. An editor can replace a restricted image. A marketing lead can revise the distribution plan. Each change gets its own version. The rights reviewer can sign once every declared asset permission is satisfied and export the manifest for that version.

The product supports persistent team accounts, invitations and campaigns created from scratch. Three fictional campaigns also give visitors an immediate way to try an expansion, a contradictory rider or a restricted location image. [Open Clearframe](https://clearframe-motion-2026.web.app) · [Judge walkthrough](JUDGING.md)

## Why hybrid AI

The producer needs assistance *before* deciding what anyone else may see. Firebase AI Logic runs the private extraction in a network-restricted frame with `ONLY_ON_DEVICE`. Clearframe verifies the SDK's returned inference source and checks that the proposed quote exists in the selected passage. The contributor can correct or reject the draft. An unavailable local model leaves manual review available.

The cloud has a different job. A contributor can inspect the campaign packet containing the shared scope, asset dependencies, verified excerpts and checks. Gemini reconciles those records through `ONLY_IN_CLOUD` and returns an advisory with its inference source. The original private upload stays in the contributor's browser. A separate team briefing uses `PREFER_ON_DEVICE` on already-shared facts. Deterministic rules evaluate the declared permissions, and a human reviewer signs the release. [Runtime implementation](../src/ai.js) · [Architecture and disclosure boundary](ARCHITECTURE.md) · [Observed model results](VERIFICATION.md)

## What was built

The studio, private agreement vault, inference routes, role-based collaboration, evaluator, version history and JSON release manifest were built for this entry. The original campaign imagery, score, fictional agreements and creative film were produced for Clearframe. The app uses React, Vite, Firebase Authentication, Firestore, App Check, Remote Config, Firebase Hosting, PDF.js, Zod and Lucide. Automated tests exercise the domain, Firestore permissions and browser workflows. The repository includes the source and local emulator setup. [Source](https://github.com/PrathmeshAdsod/clearframe) · [Apache 2.0 license](../LICENSE) · [Asset and dependency credits](../THIRD_PARTY.md)

## Instructions for judges

Open the hosted studio in desktop Chrome. Select **Explore sample workspace** for an isolated copy of the fictional campaigns. In Motion 2027, edit the use and territories, open the producer's soundtrack amendment, and inspect what leaves the device before sharing it. The cloud comparison and release manifest are under **Evidence** and **Release center**. For your own campaign, choose **Create workspace**, register, and invite a second account under **Team**. No shared credentials are needed. Private AI extraction requires a supported Chrome profile with a prepared model. [Hosted studio](https://clearframe-motion-2026.web.app) · [Full judge walkthrough](JUDGING.md)

## Demonstration film

The English review cut runs 2 minutes 17 seconds. It uses a recording of the hosted application, original campaign media, editorial overlays, English neural narration, open captions and the campaign's own score. The separate account sequence was recorded with two accounts in independent browser contexts. The rights scenarios and names in both sequences are fictional.

| Time | On screen |
| --- | --- |
| 0:00 | The client asks about paid advertising in France. |
| 0:08 | Marketing, editing and production each hold part of the answer. |
| 0:22 | The signed India version and the six-month expansion. |
| 0:36 | Three affected permissions and the assets that depend on them. |
| 0:47 | Private soundtrack amendment and the returned on-device inference source. |
| 1:01 | The producer verifies the clause and previews the exact disclosure. |
| 1:15 | The approved cloud input and an actual advisory response. |
| 1:27 | A replacement photograph and the 200-day talent amendment. |
| 1:39 | The reviewer signs V5, exports its manifest and reopens the original decision. |
| 1:53 | An owner creates a new campaign. An invited editor uploads an asset from another browser. |
| 2:06 | Open the sample or bring your own brief. |

### Reproduce the edit

The product setup is in the [README](../README.md). For capture, use a dedicated Chrome profile with the local model prepared according to the [verification guide](VERIFICATION.md). The optional production tools are FFmpeg/FFprobe, Python 3.11+, Pillow, FontTools with Brotli, kokoro-onnx, SoundFile and faster-whisper. Install the [Kokoro ONNX v1.0 model and voice pack](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) in a local directory. Caption timing uses the base English-capable Whisper model. The edit uses the bundled Geist and Bricolage Grotesque fonts.

~~~powershell
$work = '.work/film-2026'
$env:CLEARFRAME_CAPTURE_DIR = "$work/capture"
$env:CLEARFRAME_CHROME = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:CLEARFRAME_QA_PROFILE = 'C:\path\to\prepared-test-profile'
node scripts/demo/capture.mjs
node scripts/demo/team-capture.mjs
python scripts/demo/film-voice.py --work $work --models 'C:\path\to\kokoro-models'
python scripts/demo/film-captions.py --work $work --delivery delivery
python scripts/demo/film-picture.py --work $work --delivery delivery --proofs
python scripts/demo/film-picture.py --work $work --delivery delivery
python scripts/demo/film-export.py --work $work --delivery delivery
~~~

The capture records real browser interactions, requires returned on-device and cloud sources, and checks the downloaded manifest. The edit is framed for the supplied fictional campaigns. Check the proof frames when recapturing, especially if the UI or generated advisory has changed. The local export writes `delivery/Clearframe-Review.mp4` and its English SRT. [Competition rules](https://firebasehybridaihackathon.devpost.com/rules)
