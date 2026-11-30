# Clearframe · Web / Chrome

## Devpost copy

**Tagline** — Know whether this exact cut can run.

A producer has the soundtrack amendment. The editor knows which image made the final cut. The client has just added paid advertising in two new countries. Everyone needs a release decision, but the producer’s fee and settlement contact have no place in the shared campaign record.

Clearframe gives the team a rights register for the version they are actually releasing. A contributor opens an agreement in a private browser vault. Firebase AI Logic extracts a candidate clause on the device. The contributor corrects the interpretation, verifies the original quotation, and previews the exact information their teammates will receive. A cloud Gemini pass reconciles reviewed clauses and amendments across the team. Neither an extraction nor a reconciliation can sign a release.

A deterministic engine checks the asset dependencies against the requested territories, uses, channels and dates. Replacing a file or changing distribution creates a new version. A rights reviewer can sign once the declared permissions are satisfied. The exported manifest links that decision to its evidence and original scope.

The judge workspace includes a fashion campaign expanding from organic distribution in India to paid distribution in Europe, a product campaign with contradictory photography rights, and a travel campaign that needs a location image replaced. Judges can use distinct identities, upload their own files, invite a second browser, and test a new campaign from scratch.

**Built with** — Firebase AI Logic hybrid Web SDK, Chrome Prompt API, Firebase Authentication, Cloud Firestore, Firebase App Check, Remote Config, Firebase Hosting, React, Vite, PDF.js, and Playwright.

[Hosted application](https://clearframe-motion-2026.web.app) · [Source](https://github.com/PrathmeshAdsod/clearframe) · [Judge instructions](JUDGING.md)

## Judge access text for Devpost

Open the hosted site in desktop Chrome. **Explore sample workspace** opens an isolated, populated studio immediately, with no credentials to distribute. To test a team account, choose **Create workspace**. Register with email and password, create a campaign, invite a colleague, and sign back in from another browser. Private AI extraction needs a supported Chrome profile and its on-device model. Manual review is available immediately. [Open Clearframe](https://clearframe-motion-2026.web.app) · [Step-by-step walkthrough](JUDGING.md)

## Built during the hackathon

The team built the release studio, local agreement vault, Firebase inference routes, collaborative review, rights evaluator, versioned release manifests and test harnesses for this entry. The three fictional campaigns, agreements, generated campaign imagery, synthesized score and edited campaign film were created for Clearframe. The app uses open-source Firebase, React, Vite, PDF.js, Zod and Lucide libraries and bundled fonts. [Source and asset credits](../THIRD_PARTY.md)

## Three-minute demonstration

| Time | Screen action | Narration |
| --- | --- | --- |
| 0:00–0:18 | Open Motion 2027. Play a few seconds of its campaign film. Show V1’s signed scope. | “This cut can run in India for thirty days. AUREN now wants six months of paid distribution in France and Germany as well. Which permissions survive?” |
| 0:18–0:40 | Edit usage, territories and end date. Inspect the three affected permissions and an unaffected grant. | “The same files now need a longer talent release, paid soundtrack rights, and an architectural image licence outside India. The garment and editing grants still cover the request.” |
| 0:40–1:12 | Switch to Producer. Open the music amendment, show its private settlement section, and run genuine on-device extraction. Leave the returned source visible. | “The producer can read the whole agreement. Chrome’s local model proposes the usage clause. The source document stays in this browser. I can correct the interpretation before anyone else sees it.” |
| 1:12–1:41 | Check supersession, show the disclosure preview and its exact record. Share it. Inspect the cloud input and run reconciliation. | “I disclose the revised rights and a quotation. The fee and contact stay behind. Cloud Gemini can now compare the amendment with the campaign. Its finding carries the inference source and stays advisory.” |
| 1:41–2:18 | Switch to Editor and replace the courtyard image with the dune photograph. As reviewer, verify the talent extension and supersede its predecessor. | “The editor changes the file that caused the location restriction. The rights reviewer verifies the longer performance term. Each change is attributable to a separately authenticated collaborator.” |
| 2:18–2:42 | Sign V5, export its manifest, and reopen V1. | “This signature belongs to this version and these conditions. The source excerpts travel with the manifest. The original India release still has its own decision.” |
| 2:42–2:55 | Return to the judge entry screen and show the URL. | “Open your own isolated studio. Try the conflicting photography rider, bring your own agreement, or invite a second browser to challenge the decision.” |

## Recording and publication

1. Use the deployed HTTPS origin in a supported desktop Chrome profile. Prepare the model, verify a successful device result, and start a fresh judge workspace before recording. Use fictional material.
2. Record the application at 1440×900 or higher. Capture the returned source labels and the human review steps. Trim idle loading or model-download time. Keep the sign-off, original version, and access URL legible.
3. Use the English narration above or English subtitles. Keep the final export below three minutes. Review the full export with sound and verify its link opens while signed out before submitting.
4. Devpost requires a public YouTube video and a public, open-source repository. The official deadline is December 1, 2026 at 3:30 AM IST. The judging criteria are technological implementation, design, potential impact and quality of the idea. Select Web / Chrome. [Official rules](https://firebasehybridaihackathon.devpost.com/rules) · [Submission requirements](https://firebasehybridaihackathon.devpost.com/)

### Reproduce the narrated recording

Use a dedicated Chrome profile with a prepared model and the environment from the [verification guide](VERIFICATION.md). The capture runs a fresh fictional campaign through the hosted interface, waits for actual SDK responses and checks the exported V5 manifest. On Windows, the voice script uses the installed Microsoft Zira English voice. The final step needs Python, FFmpeg and FFprobe.

~~~powershell
./scripts/demo/voice.ps1
node scripts/demo/capture.mjs
python scripts/demo/assemble.py
~~~

The exported MP4 and English SRT are in `delivery/`. The screen recording uses English synthesized narration, captions and edited timing. The released walkthrough takes approximately 2 minutes 38 seconds.
