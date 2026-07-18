# Project State

## Overview

YoungBlog is a three-part personal blog system:

- `apps/blog`: public-facing blog
- `apps/admin`: admin console
- `apps/server`: backend API and persistence layer

The project was rebuilt with TypeScript for frontend/admin and Python for backend.

## Current Technical Stack

- Blog frontend: Next.js 15 + React 19 + TypeScript
- Admin frontend: Vite + React 19 + TypeScript
- Backend: FastAPI + SQLAlchemy
- Database: SQLite
- Reverse proxy: Nginx
- Service management: systemd

## Current Product Status

The project is already beyond a bare MVP and includes:

- Public homepage with hero section
- Article list and article detail pages
- Categories page
- Tags page
- About page
- Admin login
- Article create/edit/delete
- Category management
- Site settings management
- Image upload flow
- Cover image cropping flow
- Deployment on an Azure VM

## Current Deployment Shape

- Public site: `mylargeairport.fun`
- Admin site: `admin.mylargeairport.fun`
- Public blog proxied by Nginx to local Next.js service on `127.0.0.1:3000`
- API proxied by Nginx to local FastAPI service on `127.0.0.1:8000`
- Admin served by Nginx from static files under `apps/admin/dist`

## Known Infra Decisions

- Admin is not exposed through a separate public dev port in production.
- Nginx handles domain-based routing.
- systemd is used for auto-start on reboot.

## Things Future Sessions Should Check Before Big Changes

- Whether admin changes require rebuilding `apps/admin/dist`
- Whether blog changes require rebuilding and restarting the `youngblog-blog` service
- Whether backend schema changes require migration planning
- Whether favicon / cached asset changes need cache-busting file names

## Current Documentation Map

- `AGENTS.md`: entry point
- `docs/DEPLOYMENT.md`: deployment topology and remote editing workflow
- `docs/DATABASE.md`: DB details
- `docs/OPERATIONS.md`: service and troubleshooting commands
- `docs/LOCAL_SECRETS.md`: local-only sensitive notes if present
