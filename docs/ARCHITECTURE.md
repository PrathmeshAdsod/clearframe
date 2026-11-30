# Release decisions and data boundaries

~~~mermaid
flowchart LR
  F[Private TXT or PDF] --> V[Local parsing and private IndexedDB vault]
  V --> D[Device runtime with network connections blocked]
  D --> N[Firebase AI Logic ONLY_ON_DEVICE]
  N --> R[Editable draft and exact-quote check]
  V --> R
  R --> H[Human previews and verifies the disclosure]
  H --> E[Permissioned Firestore event log]
  E --> C[Firebase AI Logic ONLY_IN_CLOUD]
  C --> A[Advisory findings with returned source]
  E --> B[PREFER_ON_DEVICE shared scope briefing]
  B --> A
  E --> P[Deterministic rights checks]
  P --> S[Rights reviewer signs a revision]
  S --> M[Version-specific JSON manifest]
~~~

### Private ingestion

TXT and Markdown are read as UTF-8. PDF.js extracts selectable text on the device with page anchors and a bundled worker. Image-only PDFs need transcription. Creative video and audio belong in the shared asset library. Private inference accepts a selected passage of up to 12,000 characters. An extraction must pass the schema and match a verbatim quote before the reviewer can share it. The vault stores source text and its SHA-256 fingerprint in browser IndexedDB under workspace, campaign, and acting UID. Clearing site storage removes local documents. This is a browser-profile trust boundary, with no device encryption claim.

The private frame loads its own Firebase instance. Its Content Security Policy prohibits connections, child frames, and forms. A preflight checks Chrome model availability before invoking the device-only SDK. The parent accepts a result through a per-request message port. The frame accepts requests only from its same-origin parent. The SDK’s inference-source enum is checked against the requested route. A failed local call leaves manual review available.

### What crosses the boundary

An extracted unrestricted dimension needs support in the literal quotation. If the draft proposes a wildcard without a matching scope phrase, Clearframe marks that dimension unknown and returns a proposed grant to human review as unclear. An enumerated list stays as narrow as the extraction returned. A reviewer can inspect the agreement and correct any field before sharing it.

Only the explicit disclosure schema is accepted. It contains a reviewer, chosen shared source label and title, fingerprint, section reference, exact excerpt, normalized conditions, permission key, and any superseded record IDs. An upload of a private agreement has no corresponding shared attachment. A reviewer is responsible for removing private material from the excerpt and shared labels. Reviewed free text can contain sensitive material if deliberately disclosed.

Cloud reconciliation receives the current scope, asset identifiers and dependencies, the reviewed clauses including their amendment lineage, and the deterministic outcomes. The shared briefing receives only the scope and status of asset checks. The fictional cloud demonstration reopens one bundled fixture by ID and never receives a privately uploaded file. Firebase Remote Config selects the cloud model. App Check uses a reCAPTCHA Enterprise key restricted to the deployment domains. No debug token is embedded.

### Decisions and history

A permission key connects an asset version to a contribution. A file can have multiple dependencies, including embedded music or likeness in the finished film. Territories, channels, purposes, inclusive dates, duration, explicit prohibitions, ambiguity and obligations determine the result. Scope lists are literal categories with a reviewed wildcard for unrestricted coverage. Distinct positive and contradictory restrictive evidence remains open for human resolution. Compound or uncertain clauses can be recorded as ambiguous. This is a bounded rights representation, not an automatic interpretation of every contract.

An amendment names the active records for the same permission that it replaces. Its predecessors remain available in earlier snapshots. Substitution creates a new asset identity. Cached checks retain their proof when the asset, effective evidence conditions, and applicable attestations are unchanged. An obligation attestation binds the specific asset, evidence record and scope. Scope, evidence, asset, and obligation changes require a new release signature. An assignment or advisory note preserves the current version.

### Auth, transactions and storage

Each campaign starts from a versioned fictional template or an empty scope. Live Firestore listeners replay immutable events in order. A transaction checks the expected head, creates one event and advances the head atomically. Firestore Rules check membership, actor, role, timestamp, allowable fields and atomic sequencing. Clients independently validate every event while reconstructing a release. Uninterpretable history fails closed. The deterministic evaluator runs in the client. This architecture does not provide a server-signed legal attestation.

Team workspaces use Firebase email/password accounts. A private workspace directory is keyed by the authenticated UID. New workspaces start empty. An owner creates a role-specific invitation for one colleague. Redemption consumes the link and writes the membership and directory entry in one transaction. Firestore enforces a seven-day lifetime. A link can be redeemed by the first signed-in account that holds it. The owner can change their own working role, with each campaign event recording that same account UID and its current role. Invited members keep their assigned role.

The separate sample workspace uses Firebase anonymous accounts for its four fictional stakeholders. Its existing invitation flow lets a second browser join under one granted role. Creative uploads are shared with studio members in atomic batches of binary chunks (8 MiB maximum). The asset references a unique immutable upload. A failed later campaign transaction can leave an unreferenced upload in the workspace. Bundled samples are publicly downloadable fiction.

For reproduction, see the [Firebase SDK hybrid guide](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started), [inference source and configuration](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options), [App Check guide](https://firebase.google.com/docs/ai-logic/app-check), and [Firebase agent skills](https://firebase.google.com/docs/ai-assistance/agent-skills).
