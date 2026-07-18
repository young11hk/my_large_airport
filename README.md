# YoungBlog

YoungBlog is a minimal full-stack personal blog scaffold rebuilt with TypeScript and Python.

## Structure

```text
youngblog/
  apps/
    blog/   # Next.js public blog
    admin/  # Vite + React admin panel
    server/ # FastAPI backend
  packages/
    shared/ # Shared types and constants
  docs/
```

## MVP Scope

- Public blog homepage and article detail page
- Admin login and article management page
- Python API with auth, articles, categories, tags, and site settings

## Apps

- `apps/blog`: Next.js public-facing blog
- `apps/admin`: Vite + React admin interface
- `apps/server`: FastAPI backend
- `packages/shared`: shared TypeScript models for the frontend apps

## Quick Start

### Server

```bash
cd apps/server
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
uvicorn app.main:app --reload --port 8000
```

### Blog

```bash
cd apps/blog
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1 npm run dev
```

### Admin

```bash
cd apps/admin
npm install
VITE_API_URL=http://localhost:8000/api/v1 npm run dev
```

## Status

This repository is scaffolded for the first MVP milestone.

- API routes are in place for site settings, article list/detail, and demo admin login.
- Blog shows a home page and article detail page backed by the API.
- Admin shows demo login and article list backed by the API.
