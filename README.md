# Therapy Learning Companion (TLC)

An application-focused learning companion for therapy students before and during CPE. The product teaches one reasoning step at a time and is grounded in approved OT education content.

## Current MVP

- Two student spaces: natural companion Chat and a student-owned Folder.
- Device-local conversation history, with explicit approval before chat becomes persistent learning.
- An interconnected Mindmap that separates uploaded source coverage from reflected understanding, connected concepts and confirmed application.
- Ten-step IMH OT process learning path.
- Three-step clinical reasoning coach using a fictional scenario.
- Device-local workspace profile with role and attached-team selection.
- Clinical Reasoning evidence library for journal PDFs, citation details and reasoning links.
- A finite Evidence stream with contextual research cards, visible limitations, local feedback and Folder saving.
- A learner AI endpoint limited to the student's processed memories and relevant excerpts from their private uploaded sources. It cannot retrieve the institutional Reference Library.
- Responsive student navigation for desktop and mobile.
- Cloudflare Pages deployment with a same-project Pages Function for Gemini.

Invite-only user accounts, shared evidence storage, contribution review and server-side progress are the next platform stage. The current profile, Mindmap progress and student-uploaded files are stored only in the user's browser.

## Safety Boundary

- Do not enter patient information.
- Use fictional educational scenarios and general learning questions only.
- The companion scaffolds student reasoning; it does not make clinical decisions or replace supervision.
- Upload journal articles only, and confirm that team sharing is permitted by the article licence.

## Local Development

The Pages Function reads its local server-only configuration from the ignored `.dev.vars` file:

```dotenv
NEXTJS_ENV=development
GEMINI_API_KEY=replace_with_your_gemini_api_key
NCBI_TOOL=ot_learning_companion
NCBI_EMAIL=replace_with_your_contact_email
NCBI_API_KEY=
```

The key must never use a `NEXT_PUBLIC_` prefix. `.dev.vars` is ignored by Git; `.dev.vars.example` and `.env.example` contain only safe placeholders. The app indexes Markdown only from the vault's `Knowledge Base` folder when development or a build starts; `Reference Notes` is not included. This institutional index is exposed only in the CE/admin workspace and is not imported by learner chat.

```bash
npm install
npm run dev
```

Open `http://localhost:8788`. Both `npm run dev` and the backwards-compatible `npm run dev:web` command serve the exported interface and Pages Functions together, so `/api/ask` returns JSON. Use `npm run dev:ui` on port `3000` only for interface work that does not call the companion or other API endpoints.

## Learning Data

The prototype stores conversations, artefact metadata and compact source profiles in browser local storage. Uploaded file blobs and extracted source text are stored in IndexedDB on the same device. Relevant excerpts are selected locally and sent to the configured AI only when processing an intentional upload or supporting a chat. Source coverage remains separate from learning evidence: only a memory explicitly accepted by the student may advance the Mindmap's reflected, connected or applied state.

The reasoning routes, information-release thresholds, Mindmap evidence states and contextual-knowledge boundary are documented in `docs/learning-policy.md`.

`migrations/0001_learning_workspace.sql` defines the shared D1 schema for an authenticated deployment: users, conversations, messages, artefacts, constellation evidence, supervisor assignments and immutable submissions. R2 should hold original Word/PDF objects after authentication, access and retention rules are approved. Shared storage should not be enabled before role-based authentication is in place.

## Verification

```bash
npm run lint
npm run build
npm run cf-typegen
```

## Cloudflare Deployment

The project is configured for Cloudflare Pages in `wrangler.jsonc`. Next.js exports the interface to `out`, while `functions/api/ask.ts` provides the server-side `/api/ask` endpoint.

```bash
npm run preview
npm run deploy
```

Deployment requires a Cloudflare account and Wrangler authentication. Do not commit `.dev.vars` or any secrets.

Set the required Gemini secret before deployment:

```bash
npx wrangler pages secret put GEMINI_API_KEY --project-name ot-learning-companion
```

Pilot password recovery uses a hashed, device-specific recovery key. A browser registers itself after a successful sign-in and can then reset that account without email. Clearing browser storage removes that recovery capability; the pilot administrator must assist recovery from a new device.

PubMed works without an API key. If the project later needs the higher API-key rate limit, add the optional key as a Pages secret:

```bash
npx wrangler pages secret put NCBI_API_KEY --project-name ot-learning-companion
```

`GEMINI_MODEL`, `GEMINI_BASE_URL`, `NCBI_TOOL` and `NCBI_EMAIL` are non-secret Pages Function variables in `wrangler.jsonc`. Replace the empty `NCBI_EMAIL` value with a monitored contact email before deployment. PubMed E-utilities work without an API key at the standard NCBI rate limit; `NCBI_API_KEY` is optional for higher request volume.

## Planned Platform Services

- Cloudflare Access or equivalent invite-only authentication.
- D1 for roles, invitations, submissions, progress and feedback.
- Reviewed Markdown in GitHub as the approved knowledge source.
- Vectorize for semantic retrieval as the approved knowledge base grows. The current version uses a generated Markdown index and local relevance scoring.
- Separate contributor and Education Lead review workspaces.

Student roles never receive publishing controls. Submitted teaching material moves through privacy, clinical and education review before publication or AI indexing.
