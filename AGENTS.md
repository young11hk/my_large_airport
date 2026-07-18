# YoungBlog Agent Notes

## Read This First

When working on this project, read these files in order:

1. `docs/PROJECT_STATE.md`
2. `docs/DEPLOYMENT.md`
3. `docs/DATABASE.md`
4. `docs/OPERATIONS.md`
5. `docs/LOCAL_SECRETS.md` if it exists on the current machine

## Project Summary

YoungBlog is a personal blog system with separated frontend, admin, and backend services.

- Frontend blog: Next.js + TypeScript
- Admin panel: React + Vite + TypeScript
- Backend API: FastAPI + SQLAlchemy
- Current database: SQLite

## Structure

- `apps/blog`: reader-facing frontend
- `apps/admin`: admin panel
- `apps/server`: FastAPI backend
- `packages/shared`: shared TS types and helpers
- `docs`: project handoff and operation notes

## Important Notes

- The project has been deployed to an Azure VM.
- Domain setup uses:
  - `mylargeairport.fun` for the public blog
  - `admin.mylargeairport.fun` for the admin panel
- Do not store new production secrets in tracked docs.
- Put machine-specific passwords or secrets in `docs/LOCAL_SECRETS.md`, which is git-ignored.

## Current Expectations

- Preserve the current deployment structure unless explicitly asked to redesign it.
- Prefer updating docs when major infra, deployment, or credential workflow changes happen.
