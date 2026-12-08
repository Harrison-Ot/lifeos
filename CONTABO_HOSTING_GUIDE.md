# LifeOS on Contabo — standard Laravel deployment

This project runs as Laravel + Inertia + React + TypeScript, served by Nginx and PHP-FPM with PostgreSQL. There is no container runtime, Android companion, device pairing or step-sync API. Read your itel watch and enter each day's total on **Walking**. Access all modules in your phone's browser at the same HTTPS address.

Prepared 5 December 2026. These server instructions have not been executed on Contabo. Replace the example domain, IP, repository and email values before use. Preserve the other application's services and virtual hosts if sharing its VPS.

## 1. Server prerequisites

Use a supported Linux host with PHP compatible with composer.lock, PostgreSQL, Nginx, Composer, Node for asset builds, Supervisor and cron. Local development is verified on PHP 8.4. A fresh Ubuntu 26.04 host provides PHP 8.5 through its [standard packages](https://packages.ubuntu.com/resolute/php/php-fpm). On an existing Ubuntu/PHP 8.4 server, retain its supported PHP installation and use its actual binary/socket throughout this guide. Do not reinstall the OS or replace another site's PHP configuration.

Connect using your existing SSH account/key:

```powershell
ssh deploy@SERVER_IP
```

On a fresh Ubuntu 26.04 server:

```bash
sudo apt update
sudo apt install -y nginx postgresql postgresql-contrib supervisor cron git unzip curl composer certbot python3-certbot-nginx
sudo apt install -y php8.5-fpm php8.5-cli php8.5-pgsql php8.5-mbstring php8.5-xml php8.5-curl php8.5-zip php8.5-bcmath php8.5-intl
sudo systemctl enable --now nginx php8.5-fpm postgresql supervisor cron
php -v
composer --version
ls /run/php/
```

Install Node 24 using the [official Node installation instructions](https://nodejs.org/en/download), then verify `node --version` and `npm --version`. Node builds the React assets; no Node application process or Vite development server is required in production.

Permit your actual SSH port, HTTP 80 and HTTPS 443 in the existing OS and Contabo firewalls. Keep PostgreSQL bound locally. Contabo documents its separate [network firewall](https://docs.contabo.com/docs/network-services/firewall/). Test a second SSH session before changing access rules. Do not reset a shared server's firewall.

## 2. Domain and source

Create an A record for `lifeos.example.com` pointing to the Contabo public IPv4, at your authoritative DNS provider. Only add AAAA if IPv6 is configured and reachable.

Upload this project through a private Git repository or SFTP. A repository URL below assumes you have first committed and pushed your local source; this guide has not uploaded it for you.

```bash
sudo mkdir -p /srv/lifeos
sudo chown deploy:deploy /srv/lifeos
git clone YOUR_REPOSITORY_URL /srv/lifeos
cd /srv/lifeos
```

For SFTP, include the source, lockfiles and normal Laravel directories. Do not upload your Windows `.env`, `.local/`, vendor/, node_modules/, test databases, or generated bootstrap/cache/*.php files. Retain storage and bootstrap/cache directories. Vite assets can be built on the server or in CI and transferred as public/build/.

## 3. Dedicated PostgreSQL database

For a new database/role only:

```bash
sudo -u postgres createuser --pwprompt lifeos
sudo -u postgres createdb --owner=lifeos lifeos
```

Choose a strong database password. Do not reuse another application's role/database. If these names already exist, inspect ownership before proceeding; never overwrite an existing database merely to repeat setup.

## 4. Production environment and dependencies

```bash
cd /srv/lifeos
umask 077
cp .env.example .env
nano .env
```

Set these values:

```dotenv
APP_NAME=LifeOS
APP_ENV=production
APP_DEBUG=false
APP_URL=https://lifeos.example.com
APP_KEY=
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=lifeos
DB_USERNAME=lifeos
DB_PASSWORD="YOUR_DATABASE_PASSWORD"
SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
SESSION_ENCRYPT=true
SESSION_DOMAIN=null
QUEUE_CONNECTION=database
CACHE_STORE=database
LOG_CHANNEL=stack
LOG_LEVEL=warning
```

Use a new APP_KEY only on the first installation. Save it separately in a secret/password manager; changing it later can make encrypted journals unreadable. For this direct Nginx/PHP-FPM installation, no trusted HTTP proxy subnet is needed. If a CDN/proxy is added later, configure only its actual trusted addresses and maintain HTTPS to the origin.

```bash
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
composer check-platform-reqs --no-dev
php artisan key:generate
npm ci
npm run build
sudo chgrp -R www-data /srv/lifeos
chmod 640 .env
sudo chmod -R ug+rwX storage bootstrap/cache
sudo find storage bootstrap/cache -type d -exec chmod g+s {} \;
sudo -u www-data php artisan migrate --force
sudo -u www-data php artisan lifeos:owner you@example.com --name=Harrison
sudo -u www-data php artisan config:cache
sudo -u www-data php artisan route:cache
sudo -u www-data php artisan view:cache
```

Do not run key:generate on updates. Keep source code non-writable by the web process; only storage and bootstrap/cache need runtime write access. Avoid permissions such as chmod 777. The owner command prompts privately for a password and creates editable defaults. Public registration is intentionally disabled in production.

## 5. Nginx and HTTPS

The prepared configuration is `deploy/lifeos.nginx.conf`. Replace its example domain and confirm the PHP-FPM socket. Ubuntu 26.04 uses `/run/php/php8.5-fpm.sock` in this example; an existing PHP 8.4 installation normally uses a versioned 8.4 socket instead.

```bash
sudo cp deploy/lifeos.nginx.conf /etc/nginx/sites-available/lifeos
sudo nano /etc/nginx/sites-available/lifeos
sudo ln -s /etc/nginx/sites-available/lifeos /etc/nginx/sites-enabled/lifeos
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d lifeos.example.com --redirect
sudo certbot renew --dry-run
```

Inspect an existing symlink rather than overwriting another site. The document root must be `/srv/lifeos/public`, never the repository root. The configuration serves Vite assets and forwards only Laravel's front controller to PHP-FPM. Nginx passes the HTTPS state directly to PHP; there is no intermediate HTTP application server.

Production rejects insecure application requests. Finish certificate issuance and use the HTTPS URL for login. Certbot's HTTP certificate challenge can still be served from .well-known. See [Laravel's deployment guidance](https://laravel.com/php/docs/13.x/deployment) and [Certbot's Nginx instructions](https://certbot.eff.org/instructions).

## 6. Persistent queue worker

Review `deploy/lifeos-worker.conf`, especially its PHP binary and project path:

```bash
sudo cp deploy/lifeos-worker.conf /etc/supervisor/conf.d/lifeos-worker.conf
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl status
```

It runs one database queue worker as www-data, retries failures, rotates its log and restarts automatically. Keep the worker timeout below the database queue's retry_after setting. See [Laravel queue supervision](https://laravel.com/php/docs/13.x/queues#supervisor-configuration).

## 7. Scheduler

Add this one entry using `sudo crontab -u www-data -e`, preserving any entries for other applications:

```cron
* * * * * cd /srv/lifeos && /usr/bin/php8.5 artisan schedule:run >> /srv/lifeos/storage/logs/scheduler.log 2>&1
```

Adjust the PHP binary for an existing 8.4 host. Add log rotation for scheduler.log on the server. Do not also run a persistent schedule:work process in production. Reminders respect the user's timezone and quiet hours; configure them in LifeOS. Current delivery is in-app, not external push/email/SMS. See [Laravel's scheduler](https://laravel.com/php/docs/13.x/scheduling).

## 8. Verify and access on your phone

```bash
curl -I https://lifeos.example.com/login
curl --fail https://lifeos.example.com/up
sudo -u www-data php artisan migrate:status
sudo -u www-data php artisan schedule:list
sudo -u www-data php artisan queue:failed
sudo supervisorctl status
```

Sign in and verify units, real exam dates, tasks, financial calculations, journal privacy and a reminder outside quiet hours. Server deployment is not verified merely by a healthy /up route; these instructions still require execution on your actual VPS.

On your phone, open `https://lifeos.example.com`. Use **Add to Home screen** or **Install app** if your browser offers it. No APK, Android Studio, device connection or token is needed. Your computer's localhost address is not a hosted phone address.

For steps: open **Activity / Walking**, choose the date, enter the number shown on your itel watch and save. Entering the same date again corrects that day's total instead of adding duplicate steps. Goal and history charts update from these records. There is no automatic watch synchronization or CSV import.

## 9. Backups and recovery

Before relying on the system, back up PostgreSQL and preserve APP_KEY separately. Example manual backup, as deploy:

```bash
umask 077
mkdir -p /srv/lifeos-backups
pg_dump -h 127.0.0.1 -U lifeos -W -Fc lifeos > /srv/lifeos-backups/lifeos-$(date -u +%Y%m%dT%H%M%SZ).dump
```

The command prompts for the database password. Verify its exit status and nonempty archive. Encrypt archives before moving them off-site. For automation, use a protected password/secret mechanism, monitored failures, daily scheduling and retention. Server snapshots do not replace independent database backups.

Restore first into a separate disposable database owned by lifeos. Test records and journal decryption with the original APP_KEY in an isolated staging app. Do not overwrite live personal data for a recovery drill or run staging notification workers against live data.

## 10. Updates

Back up first and review/test migrations. For a planned deployment:

```bash
cd /srv/lifeos
sudo -u www-data php artisan down
git pull --ff-only
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
composer check-platform-reqs --no-dev
npm ci
npm run build
sudo -u www-data php artisan migrate --force
sudo -u www-data php artisan config:cache
sudo -u www-data php artisan route:cache
sudo -u www-data php artisan view:cache
sudo -u www-data php artisan queue:restart
sudo -u www-data php artisan up
```

If a step fails, investigate while maintenance remains enabled; do not blindly continue. Keep the previous release and a tested backup. Breaking database changes require a separate rollback plan. Restart workers after deployment; do not regenerate APP_KEY. Confirm PHP opcache picks up the release, reloading the correct PHP-FPM service if needed. On a shared server, a PHP-FPM reload can also affect other sites using that service.

## Troubleshooting

### Install LifeOS on a phone or desktop

After HTTPS is working, open your domain and choose **Install app** in LifeOS's top bar. Chrome/Edge may offer a native installation prompt; otherwise use the browser menu's Install app or Add to Home screen option. On iPhone, open Safari → Share → Add to Home Screen, keep Open as Web App enabled if shown, then Add. Use the same sign-in account.

Deploy public/manifest.webmanifest, public/sw.js, public/offline.html and public/icons/ alongside the production build. The provided Nginx example revalidates sw.js instead of keeping it in a long-lived cache. Confirm these files return successfully over HTTPS. Installation support varies by browser; test on the actual phone. The app still needs internet for loading/saving records. Only its public offline page and icons are stored offline. Installing does not enable background phone alarms.

| Symptom | Check |
|---|---|
| 502 | PHP-FPM service and the socket in the dedicated Nginx site |
| Missing assets | public/build/manifest.json and npm run build |
| Permission errors | www-data read access to source/.env and write access only to storage/bootstrap/cache |
| 419/login loop | HTTPS, APP_URL, stable APP_KEY and secure session cookies |
| Database error | Dedicated role/password, PDO PostgreSQL, host/port and migrations |
| No reminders | Supervisor worker, cron entry, quiet hours and failed jobs |
| No water breaks | In Activity, schedule today's remaining breaks after choosing times; future days need scheduling again. Check worker/cron and quiet hours. |
| Cannot open on phone | Public HTTPS domain, DNS and firewall; not localhost |
| Incorrect steps | Edit the existing day's watch total; no automatic collection is configured |
