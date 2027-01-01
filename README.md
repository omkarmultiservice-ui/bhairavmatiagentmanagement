# BhairavMati Analytics — Agent Management

Separate Next.js 15 / React 19 frontend for Agents, Site Areas and Properties.

## Included UI
- Dedicated menu sections for Agents, Site Areas and Properties.
- Dashboard metrics, searchable tables and create/edit/delete controls.
- Property activation action requiring APPROVED status, title, address and site area.
- Responsive admin layout.
- Server-side API proxy; backend service token is never exposed to browser JavaScript.
- Temporary HTTP-only admin access-code gate for controlled setup.

## Vercel environment variables
- `BACKEND_API_URL`: deployed backend origin.
- `BACKEND_API_TOKEN`: server-only backend service token.
- `BACKEND_ORGANIZATION_ID`: positive numeric organisation ID.
- `ADMIN_ACCESS_CODE`: long random temporary admin access code.

## Important integration gaps
The current backend has GET/POST handlers for `/api/v1/agents`, `/api/v1/site-areas` and `/api/v1/properties`. PATCH and DELETE handlers are not yet present, so edit/delete and activation actions will receive backend errors until those backend routes are implemented. The UI does not claim these actions are live until then.

Backend list routes filter by `organization_id`. The Hadapsar area, two properties and Ravi's agent were inserted manually with `organization_id = NULL`, so they will not appear in the current APIs that require a positive organisation ID. Create/select an organisation and perform an explicit data migration/assignment before expecting these records to load.

The access-code gate is a temporary setup gate, not production user authentication. Before public launch, replace it with the existing `users` table login/session mechanism and server-side role checks. Keep `Admin` as the highest role; implement any future `SubAdmin` permissions explicitly. No database passwords or API secrets are committed.

## Local run
`npm install`
`npm run dev`
`npm run typecheck`
`npm run build`

## Deals workflow UI

The Deals menu now loads the backend deal list and provides a workflow workspace with current-stage details and stage-history inspection for each deal. When no deals exist, it displays an empty pipeline state and a workflow preview. Stage changes are intentionally disabled until the backend exposes a secure transactional stage-transition endpoint that validates allowed transitions, records history/activity, and enforces deal resource locks. The current backend only exposes GET `/api/v1/deals/:id/stage` for stage inspection; do not enable stage mutation in the UI before the backend transition route is implemented.


The workspace provides separate **Sale Deals** and **Rental Deals** pages. Each page filters the shared deal API by its own deal type and shows only its corresponding pipeline, stage details, and history. The two workflows remain distinct in the UI; backend transition safeguards are still required before enabling stage changes.
