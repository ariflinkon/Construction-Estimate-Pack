# The live app

Address: https://geckox.net/estimate. In every command, `php` means `/opt/alt/php84/usr/bin/php`.

| Part | Place on the server |
|---|---|
| App | `~/domains/geckox.net/estimate-app` |
| Public files | `~/domains/geckox.net/public_html/estimate`, written by `deploy/install.sh` |
| Settings and secrets | `estimate-app/.env` |
| Errors | `estimate-app/storage/logs` |

No cron entry is needed.

## First time live, in this order

1. **License Panel**: put the new version live and apply the database update. It adds the product `geckox-estimate` with its plans.
2. **Database**: in hPanel, make a new MariaDB database and user for this app.
3. **This app**, in `~/domains/geckox.net`:
   ```
   git clone https://github.com/ariflinkon/Construction-Estimate-Pack.git estimate-app
   cd estimate-app
   ESTIMATE_DB=… ESTIMATE_DB_USER=… ESTIMATE_DB_PASS=… php deploy/configure.php
   ```
   A private repository needs a read-only deploy key first. `configure.php` replaces the database password with a new random one.
4. **The shared secret**: put the same random text (`openssl rand -hex 32`) in `GECKOX_TOOL_SECRET` in this `.env` and `ESTIMATE_TOOL_SECRET` in the `.env` of geckox.net. Nobody else may see it.
5. `sh deploy/install.sh`
6. **geckox.net**: put the new version live the usual way, with `php artisan migrate --force` and `php artisan optimize`.
7. `sh deploy/check.sh`, back in this app.
8. Look at prices and texts in Admin, Catalog, Products, Construction Estimate Pack. Switch it to **Active**. Now it is in the Tools menu.
9. Sign in as an administrator, open the app, "বাজার দর প্রকাশ", and put in real labour prices.

## Put a new version live

`git pull --ff-only`, `sh deploy/install.sh`, `sh deploy/check.sh`. The build is in the repository.

## The guide video

"ভিডিও গাইড" on the first page plays `/videos/estimate-guide.mp4` of geckox.net. The file is in the Business Hub, `public/videos`.

## Backups

The app makes none of its own. Include its database in the hosting backup.
