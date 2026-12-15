# TeamOS — dependency-aware project workspace

**Live application:** [teamos-ai.onrender.com](https://teamos-ai.onrender.com/)

**Repository:** [github.com/aaditisingh491-del/teamos-ai](https://github.com/aaditisingh491-del/teamos-ai)

TeamOS is a full-stack project and task management application. Each account has its own projects, a three-column board, task priorities and deadlines, multiple prerequisites, blocker detection, and on-demand Gemini project insights.

## Interface and demo

The redesign includes an editorial landing page, an accessible sample workspace, and an authenticated workspace with overview, projects, task board/list views, filters, and a Gemini insight screen. The demo uses clearly labelled synthetic data and is read-only. Task owners are text labels; “My tasks” matches the profile name exactly, and does not imply membership or collaboration. Recent activity shows project creation only, because the existing API does not provide an audit feed. The AI screen requests one comprehensive analysis from the existing endpoint, rather than pretending to support a free-form chat.

Task cards support drag and drop on desktop and accessible edit/status controls for keyboard and touch. A task cannot be completed before its prerequisites; the server remains authoritative. The redesign bundles DM Sans and DM Serif Display under the SIL Open Font License and selected Lucide icons under their included license.

## Technology stack

- Frontend: HTML, CSS, and vanilla JavaScript
- Backend: Node.js and Express
- Database: PostgreSQL on Supabase
- Authentication: bcrypt and JWT in HttpOnly cookies
- AI: Google Gemini API
- Hosting: Render free web service

## Architecture

The browser uses plain HTML, CSS and JavaScript served by an Express application. Same-origin JSON API requests use a signed, eight-hour JWT in an HttpOnly, SameSite=Strict cookie; passwords are hashed with bcrypt. Express authorizes every project and task by account. PostgreSQL stores accounts, projects, tasks and dependency edges in the `teamos` schema. SQL parameters protect query values. Project-level transactions serialize task edits, validate same-project dependencies, reject cycles, and prevent completion while prerequisites are incomplete. Google Gemini is called from the server only on request; the API key never reaches the browser. Project names, descriptions and task details are sent to Google for that feature, so use it only with data you are comfortable sending to Gemini.

This is an individual-account workspace: owner names are labels, not shared memberships or real-time collaboration. Signing out clears the browser cookie, but a copied JWT remains valid until expiry; password resets, email verification, session revocation, persistent distributed rate limiting and invitations are not implemented. The in-memory login limiter resets on restart and is appropriate for a demo, not high-scale deployment.

## Local setup

Requires Node.js 20 or later and PostgreSQL. Supabase's **session pooler** is suitable for IPv4 networks. The existing Supabase configuration uses port 5432. Use a database dedicated to this app or an account with permission to create the `teamos` schema and tables.

1. Install dependencies: `npm ci`.
2. Copy `.env.example` to `.env` if needed and set `DATABASE_URL` and a random `JWT_SECRET` of at least 32 characters. URL-encode special characters in the database password. Set `GEMINI_API_KEY` to enable insights. Never commit `.env` or share these values.
3. Run `npm run migrate` to create the schema and tables. The migration is idempotent for the initial schema; it does not upgrade incompatible pre-existing tables.
4. Run `npm start`, then open `http://localhost:3000`. Register an account and create a project.
5. Run `npm test` to exercise authentication, project isolation, dependencies, and persistence against the configured database. Tests create and delete uniquely named test users and associated data. Do not run against a database where that is inappropriate.
6. Optionally run `npm run test:gemini` to send a small synthetic project to Gemini and check the live response. This uses API quota and creates then removes a disposable database account. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` to override it. Review Google’s current free-tier availability and limits for your account before use.

The database connection verifies the server certificate and hostname. Supabase's published root CA is included in `certs/supabase-ca.crt` (source: [Supabase documentation](https://supabase.com/docs/guides/integrations/build-a-supabase-oauth-integration/database-token-access-for-trusted-partners)); for another provider set `DB_SSL_CA` to its trusted CA file, or omit it to use Node's trusted roots. For a local PostgreSQL instance only, `DB_SSL=false` permits a non-TLS connection. Remove `sslmode` and other SSL parameters from `DATABASE_URL` so they cannot silently override the configured TLS options. See [Supabase connection guidance](https://supabase.com/docs/guides/database/connecting-to-postgres) for pooler details and certificate verification.

The previous prototype stored data only in the browser's `team-v1` localStorage. It is not automatically imported; the new application does not write task data to localStorage. The prior browser data remains in that browser unless cleared.

## Free deployment (Render + Supabase)

The included `render.yaml` describes a free Render web service that serves both UI and API. Deployment requires a Render account, Git provider authorization, and the code in a repository accessible to Render. Never push without reviewing the changes and secrets first.

1. Apply `npm run migrate` to the target database from a trusted machine with the target `DATABASE_URL` and CA configured. Back up any existing database first. Free Render web services do not provide shell access for a migration job.
2. After approving a push, connect the repository to Render and create a Blueprint from `render.yaml`, or create a Node web service with build command `npm ci`, start command `npm start`, and health check `/api/health`.
3. Configure `DATABASE_URL`, `JWT_SECRET` (or use Render's generated value), and optionally `GEMINI_API_KEY` in Render's environment settings. Set `NODE_ENV=production`. For a custom domain, set `APP_ORIGIN` to the exact public HTTPS origin, without a trailing slash. Otherwise Render's `RENDER_EXTERNAL_URL` is used for same-origin checks. Use HTTPS: production session cookies are Secure.
4. Deploy and check `/api/health`, then register and exercise the board. Gemini calls can incur provider usage and are subject to the provider's current limits.

[Render's free web service](https://render.com/docs/free) spins down after inactivity, has usage limits, and is intended for demos; availability and pricing can change. Supabase free-tier limits and project inactivity policies also apply. A GitHub Pages static site alone cannot run this Express application. Keep environment values out of source control and use a dedicated database and strong secrets for any public deployment.

## API overview

- `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`; `GET /api/auth/me`
- `GET` / `POST /api/projects`; `PATCH` / `DELETE /api/projects/:pid`
- `GET` / `POST /api/projects/:pid/tasks`; `PUT` / `DELETE /api/projects/:pid/tasks/:tid`
- `POST /api/projects/:pid/insights`; `GET /api/health`

Task writes accept `title`, `owner`, `status` (`todo`, `doing`, `done`), `priority` (`low`, `medium`, `high`), `due_date` (YYYY-MM-DD or null), and `dependencies` (task IDs). All project and task routes require a valid session. The AI returns recommendations; it does not change tasks automatically.
