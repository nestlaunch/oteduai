# OT Learning Companion

A guided learning companion for occupational therapy students before and during CPE. The product teaches one reasoning step at a time and is grounded in approved OT education content.

## Current MVP

- Interactive constellation for orientation before and during CPE, with persistent completion and CPE experience markers.
- Ten-step IMH OT process learning path.
- Three-step clinical reasoning coach using a fictional scenario.
- Device-local workspace profile with role and attached-team selection.
- Clinical Reasoning evidence library for journal PDFs, citation details and reasoning links.
- AI training-question interface grounded in approved Markdown, with a no-patient-information confirmation.
- Responsive student navigation for desktop and mobile.
- Cloudflare Workers deployment configuration through OpenNext.

Invite-only user accounts, shared evidence storage, contribution review and server-side progress are the next platform stage. The current profile, constellation progress and journal PDFs are stored only in the user's browser.

## Safety Boundary

- Do not enter patient information.
- Use fictional educational scenarios and general learning questions only.
- The companion scaffolds student reasoning; it does not make clinical decisions or replace supervision.
- Upload journal articles only, and confirm that team sharing is permitted by the article licence.

## Local Development

The Ask feature reads its local server-only configuration from the ignored `.dev.vars` file:

```dotenv
NEXTJS_ENV=development
OPENAI_API_KEY=replace_with_your_openai_api_key
```

The key must never use a `NEXT_PUBLIC_` prefix. `.dev.vars` is ignored by Git; `.dev.vars.example` and `.env.example` contain only safe placeholders. The app indexes Markdown only from the vault's `Knowledge Base` folder when development or a build starts; `Reference Notes` is not included.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run build
npm run cf-typegen
npx opennextjs-cloudflare build
```

## Cloudflare Deployment

The project is configured for Cloudflare Workers in `wrangler.jsonc`.

```bash
npm run preview
npm run deploy
```

Deployment requires a Cloudflare account and Wrangler authentication. Do not commit `.dev.vars` or any secrets.

Set the deployed Worker secret before deployment:

```bash
npx wrangler secret put OPENAI_API_KEY
```

`OPENAI_MODEL` and `OPENAI_BASE_URL` are non-secret Worker variables in `wrangler.jsonc`.

## Planned Platform Services

- Cloudflare Access or equivalent invite-only authentication.
- D1 for roles, invitations, submissions, progress and feedback.
- Reviewed Markdown in GitHub as the approved knowledge source.
- Vectorize for semantic retrieval as the approved knowledge base grows. The current version uses a generated Markdown index and local relevance scoring.
- Separate contributor and Education Lead review workspaces.

Student roles never receive publishing controls. Submitted teaching material moves through privacy, clinical and education review before publication or AI indexing.
