# Deployment

## Production Topology

Production is hosted on an Azure virtual machine.

- VM OS: Linux VM
- Public blog domain: `mylargeairport.fun`
- Admin domain: `admin.mylargeairport.fun`

## Runtime Routing

Nginx handles routing:

- `mylargeairport.fun` -> Next.js blog service on `127.0.0.1:3000`
- `admin.mylargeairport.fun` -> static admin files from `apps/admin/dist`
- `/api/` -> FastAPI on `127.0.0.1:8000`
- `/uploads/` -> FastAPI uploads path on `127.0.0.1:8000`

## Services

systemd services in use:

- `youngblog-blog.service`
- `youngblog-api.service`
- `nginx.service`

These are configured to auto-start on reboot.

## Remote Update Workflow

Typical production update patterns:

### Blog frontend changes

1. Update source locally in `apps/blog`
2. Build locally or on server
3. Sync `.next` and any changed public assets
4. Restart `youngblog-blog.service`

### Admin frontend changes

1. Update source locally in `apps/admin`
2. Build `apps/admin`
3. Replace `apps/admin/dist` on server
4. No app server restart is needed for static admin assets, but Nginx should still be checked if behavior looks stale

### Backend changes

1. Update source in `apps/server`
2. Install dependencies if needed
3. Restart `youngblog-api.service`

## Domains and DNS

Current domain model:

- `mylargeairport.fun`: public site
- `admin.mylargeairport.fun`: admin site

DNS has previously been configured through Alibaba Cloud DNS.

## Notes For Future Sessions

- Asset caching matters, especially for favicons and static bundles.
- If a static asset appears unchanged, prefer changing the filename instead of only replacing the file.
