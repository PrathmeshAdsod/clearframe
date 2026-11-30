# Clearframe · Web / Chrome

## Which campaign assets can we release, where and for how long?

Before a creative team launches a campaign, someone has to establish whether each photograph, performance and soundtrack is cleared for the planned use. A month later, the same work might become a paid ad, enter a new market or run past a licence expiry. A sign-off for the original campaign answers only part of the new question.

The editor can identify the files in the cut. The producer has the agreements. Marketing knows the channels, markets and dates. Asking everyone to forward their contracts puts fees and unrelated terms in front of people who only need one clause. A reviewer still has to connect that clause to the right asset and version.

## Who needs the answer?

Clearframe is built for creative agencies and in-house brand studios that release work across channels or reuse it across markets. The marketing lead sets the distribution plan, the editor identifies the creative assets, the producer verifies contributor permissions, and the rights reviewer signs the decision. Each can work from a separate account in the same workspace.

## One release decision for one campaign version

A team can start from an empty workspace, invite colleagues, create a campaign and upload its own creative files and agreements. An asset can depend on several permissions. A finished film, for example, can require music, performance and photography rights.

Clearframe checks the declared dependencies against the intended use, territories, channels and dates. Changing the scope, an asset or its supporting evidence produces a new version. Once every declared permission is satisfied, the rights reviewer can sign and export a manifest linking that version to its scope, assets and reviewed excerpts. The previous release keeps its own decision.

## Why hybrid AI belongs here

The producer needs help finding the relevant clause *before* deciding what to share. Firebase AI Logic runs the private extraction on the device. The app checks that the returned quote appears in the source. The producer checks the interpretation, corrects it if necessary, and previews the exact disclosure. The original agreement stays in that contributor’s browser.

The cloud comparison starts with the team’s shared facts. Gemini compares the approved evidence, including amendments, against the assets and release plan. Its finding is advisory. The interface shows where inference ran, deterministic checks govern readiness, and the rights reviewer owns the signature.

I built the collaborative studio in React, with Firebase Authentication for team accounts and Firestore rules to enforce workspace roles. Clearframe's release evaluator tracks which permissions each asset needs and preserves each signed decision. The export ties those checks back to the reviewed evidence.

## A worked example and a fresh start

The film follows one fictional fashion campaign. Expanding an India release to six months of paid distribution in France and Germany opens three gaps. The producer verifies a worldwide soundtrack amendment. The editor replaces an India-only photograph. The reviewer checks a 200-day performance extension against the 181-day run. All 25 declared asset-permission checks pass on V5. The signed V1 is still available.

At **1:53**, the film leaves that example. A studio owner creates a new campaign, an editor joins from a second browser and uploads a photograph, and the owner sees it in the shared library. Anyone can take that path with their own work.

## What testing changed

In one offline evaluation the model found the exact wording of a 45-day licence but interpreted “all channels” as Website. That is why Clearframe shows the source and the editable interpretation together. Another regression test caught a worldwide grant clearing a release whose requested territory was still unknown. The evaluator now requires clarification.

The verification record includes live device and cloud inference, cross-browser team access, offline source review, and export of a signed release from a new campaign. [Verification record](https://github.com/PrathmeshAdsod/clearframe/blob/main/docs/VERIFICATION.md)

## Where Clearframe goes next

The next step is to evaluate reuse requests with producers and rights reviewers using agreements they already work with. Three questions matter. How long does it take to reach a decision after the brief changes? Which proposed fields do reviewers correct? Can a teammate reconstruct the approval from the exported manifest? The first proposed extension is an expiry alert that identifies the affected campaign versions and the evidence that needs renewal.

## Try it with your own campaign

Choose **Create workspace** to register, start a campaign and invite a colleague. Choose **Explore sample workspace** for an immediate walkthrough of three fictional campaigns. Both use the same release workflow. [Open Clearframe](https://clearframe-motion-2026.web.app) · [Judge walkthrough](https://github.com/PrathmeshAdsod/clearframe/blob/main/docs/JUDGING.md)

## Demonstration film

[Watch the 2:17 English demonstration](https://youtu.be/DLaz_21l_jQ). It uses a recording of the hosted application, original campaign media, editorial overlays, English neural narration, open captions and the campaign's own score. The separate account sequence was recorded with two accounts in independent browser contexts. The rights scenarios and names in both sequences are fictional.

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
