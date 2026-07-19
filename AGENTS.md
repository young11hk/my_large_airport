# YoungBlog Agent Notes

## Read This First

When working on this project, read these files in order:

1. `AGENTS.md`
2. `docs/SUPABASE_BAAS_DEPLOYMENT.md` if present on the current branch
3. `docs/PROJECT_STATE.md`
4. `docs/DEPLOYMENT.md`
5. `docs/DATABASE.md`
6. `docs/OPERATIONS.md`
7. `docs/LOCAL_SECRETS.md` if it exists on the current machine

Important: some `docs/*` files still describe the original Azure VM deployment. Treat this file as the current top-level handoff when branch-specific docs disagree.

## Current Branch / Deployment Status

The active `main` branch is now the Vercel + Supabase BaaS version.

- GitHub repo: `young11hk/my_large_airport`
- `main`: Supabase BaaS production direction
- `supabase-baas`: same BaaS implementation branch, kept as a named reference
- `azure-baseline`: preserved Azure/Linux deployable baseline

The previous Azure/FastAPI version was pushed before the BaaS rewrite and should remain available on `azure-baseline`.

## Current Production Direction

YoungBlog is now intended to run without the FastAPI backend in production:

- Public blog: Vercel project rooted at `apps/blog`
- Admin panel: Vercel project rooted at `apps/admin`
- Auth: Supabase Auth
- Database: Supabase Postgres
- Images: Supabase Storage bucket `youngblog-assets`
- Backend API: Supabase auto-generated Data API, called through `@supabase/supabase-js`

The FastAPI app in `apps/server` remains in the repository as the old backend/reference implementation and for the Azure baseline branch. Do not assume it is used by the current `main` production path.

## Current Data State

Supabase setup has been run:

- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_seed_demo_content.sql`

Then local data was migrated with:

- `scripts/migrate-sqlite-to-supabase.mjs --replace`

Verified migrated target counts:

- `articles`: 8
- `categories`: 4
- `tags`: 6
- `site_config`: 1
- `article_tags`: 8
- `storage/avatar`: 2 files
- `storage/article`: 7 files

The migration used a Supabase secret key supplied during the session. That key was not written to tracked files. Because it was exposed in chat, future sessions should recommend rotating/deleting that key in Supabase.

## Project Summary

YoungBlog is a personal blog system with separated public blog and admin applications.

Current `main` stack:

- Frontend blog: Next.js 15 + React 19 + TypeScript
- Admin panel: React + Vite + TypeScript
- Shared types/helpers: `packages/shared`
- Database/Auth/Storage: Supabase
- Deployment: Vercel projects for blog and admin

Legacy/Azure stack preserved on `azure-baseline`:

- Blog frontend: Next.js + TypeScript
- Admin panel: React + Vite + TypeScript
- Backend API: FastAPI + SQLAlchemy
- Database: SQLite
- Reverse proxy/service management: Nginx + systemd on Azure VM

## Structure

- `apps/blog`: reader-facing Next.js frontend. In `main`, data is read directly from Supabase.
- `apps/admin`: Vite admin panel. In `main`, login/CRUD/upload use Supabase directly.
- `apps/server`: legacy FastAPI backend/reference implementation. Active for Azure baseline, not active for BaaS production.
- `packages/shared`: shared TS types, Markdown helpers, and presentation helpers.
- `supabase/migrations`: SQL schema, RLS policies, Storage bucket/policies, and seed content.
- `scripts/migrate-sqlite-to-supabase.mjs`: optional local SQLite/uploads migration into Supabase.
- `docs`: handoff and operation notes. Some docs still describe Azure and should be interpreted with branch context.

## Important Environment Variables

For Vercel blog project:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

For Vercel admin project:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_STORAGE_BUCKET=youngblog-assets`

Supabase now labels the browser-safe anon key as a publishable key. It is expected to start with `sb_publishable_...`.

Never put Supabase secret/service-role keys into Vercel frontend projects. Secret keys are only for local migration scripts or trusted server-side jobs.

## Security Notes

- Public visitors can read blog content because RLS policies allow public `select`.
- Admin writes require Supabase Auth because write policies target `authenticated`.
- Current RLS is sufficient for a single-owner personal site, but any future multi-user or public-signup direction needs stricter admin authorization.
- If public signups are enabled later, add an admin allowlist/profile table and update RLS policies before allowing writes.
- Rotate any Supabase secret key that has been pasted into chat or stored outside a secret manager.

## Current Expectations

- Keep `main` as the Vercel + Supabase BaaS direction unless the user explicitly asks to return to Azure/FastAPI.
- Keep `azure-baseline` as the rollback/reference branch for the old VM deployment.
- Prefer updating this file and branch-specific docs when deployment, auth, database, or credential workflows change.
- Do not store production secrets in tracked docs.
- Put machine-specific passwords or secrets in `docs/LOCAL_SECRETS.md`, which is git-ignored.

## Future Development Direction

Likely next steps:

- Add stricter admin-only RLS policies instead of broad `authenticated` write access.
- Improve Supabase Auth UX in admin, including logout/session recovery and clearer auth errors.
- Decide whether to delete/archive `apps/server` from `main` once the BaaS path is fully trusted.
- Add typed Supabase database definitions instead of hand-maintained row types in `apps/blog/lib/api.ts` and `apps/admin/src/api.ts`.
- Add smoke tests for blog reads and admin CRUD against a test Supabase project.
- Add content features: drafts, scheduled publishing, richer tags/categories, search, comments, analytics, and media management.
- Revisit domain setup after Vercel blog/admin projects are stable.

## Verification Commands

Use these before claiming the BaaS app builds:

```bash
npm --workspace apps/blog run build
npm --workspace apps/admin run build
node --check scripts/migrate-sqlite-to-supabase.mjs
```

Use these when checking the Azure baseline branch:

```bash
git switch azure-baseline
npm --workspace apps/blog run build
npm --workspace apps/admin run build
source apps/server/.venv/bin/activate
python -m compileall apps/server/app
pip install -e apps/server
```
