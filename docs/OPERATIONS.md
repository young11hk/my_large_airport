# Operations

## Common Service Checks

Use these on the server:

```bash
sudo systemctl status youngblog-blog
sudo systemctl status youngblog-api
sudo systemctl status nginx
```

## Restart Services

```bash
sudo systemctl restart youngblog-blog
sudo systemctl restart youngblog-api
sudo systemctl restart nginx
```

## View Logs

```bash
sudo journalctl -u youngblog-blog -n 100 --no-pager
sudo journalctl -u youngblog-api -n 100 --no-pager
sudo journalctl -u nginx -n 100 --no-pager
```

## Common Troubleshooting

### Public site returns 502

Check:

1. `youngblog-blog.service` status
2. Nginx status
3. Whether Next.js is listening behind Nginx

### Admin loads but looks outdated

Check:

1. whether `apps/admin/dist` was actually rebuilt
2. whether the correct built JS bundle is referenced in `apps/admin/dist/index.html`
3. whether browser cache is still serving an old asset

### API-related failures

Check:

1. `youngblog-api.service`
2. Nginx `/api/` proxy
3. DB availability and backend env configuration

## Favicons and Static Asset Caching

If icon or bundle updates do not appear:

- prefer new filenames for assets
- verify the HTML references changed filenames
- ask the user to hard refresh or reopen the tab
