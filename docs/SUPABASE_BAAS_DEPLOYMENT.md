# Supabase BaaS Deployment

This branch removes the runtime need for the FastAPI backend in production. The public blog and admin panel connect directly to Supabase:

- Supabase Auth: admin login
- Supabase Postgres: articles, categories, tags, site settings
- Supabase Storage: images
- Vercel: deploys only `apps/blog` and `apps/admin`

`apps/server` remains in the repository as the previous Azure backend reference.

## Supabase Manual Setup

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run `supabase/migrations/001_initial_schema.sql`.
4. If you do not migrate local data, run `supabase/migrations/002_seed_demo_content.sql`.
5. In Authentication, create your admin user manually.
6. Copy these values:
   - Project URL
   - anon public key

The anon key is safe to use in frontend apps because table and Storage access is controlled by RLS policies.

## Optional Local Data Migration

If you want to migrate local SQLite data, run:

```bash
npm install
export SUPABASE_URL='https://your-project.supabase.co'
export SUPABASE_SERVICE_ROLE_KEY='your-service-role-key'
export SUPABASE_STORAGE_BUCKET='youngblog-assets'
node scripts/migrate-sqlite-to-supabase.mjs --replace
```

The migration script:

- Reads `apps/server/youngblog.db`
- Uploads local files from `apps/server/uploads`
- Rewrites `/uploads/avatar/...` and `/uploads/article/...` URLs to Supabase Storage public URLs
- Inserts categories, tags, site settings, articles, and article/tag links

It does not migrate `admin_users`, because Supabase Auth users must be created in Supabase Authentication.

## Vercel Projects

Create two Vercel projects from the GitHub repository.

### Blog

- Root directory: `apps/blog`
- Framework preset: Next.js
- Install command: `cd ../.. && npm install`
- Build command: `cd ../.. && npm --workspace apps/blog run build`
- Environment:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Admin

- Root directory: `apps/admin`
- Framework preset: Vite
- Install command: `cd ../.. && npm install`
- Build command: `cd ../.. && npm --workspace apps/admin run build`
- Output directory: `dist`
- Environment:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SUPABASE_STORAGE_BUCKET=youngblog-assets`

## Smoke Tests

- Blog homepage loads articles.
- Article detail pages open.
- Category and tag pages filter correctly.
- Admin can log in with the Supabase Auth user.
- Admin can create, edit, and delete articles.
- Image uploads return Supabase Storage public URLs and render in both apps.
