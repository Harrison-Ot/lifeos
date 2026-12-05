# LifeOS: Contabo hosting and mobile access

Prepared 5 December 2026. This runbook is tailored to the deployment files in this repository. It has not been executed on a Contabo server. The other project's hosting guide is not present here, so no previous server configuration is assumed.

## 1. Deployment layout

```text
Computer / phone browser -> HTTPS domain -> host Nginx -> localhost:8080
                                                       -> container Nginx -> Laravel
Android companion       -> same HTTPS domain /api/...   -> PostgreSQL
                                                       -> queue + scheduler
```

The full system runs as a responsive website. The native Android companion currently provides step tracking and synchronization; academics, finance, journals and the other modules are accessed through the website on your phone.

Replace `lifeos.example.com`, `SERVER_IP`, `YOUR_REPOSITORY_URL` and example emails with your details. A domain/subdomain pointing to the VPS is needed for this HTTPS setup. Android uses that same domain; it needs no separate server.

## 2. VPS, DNS and access

Use Ubuntu 24.04 LTS x86-64 or a compatible existing Ubuntu host. A practical starting estimate for personal use is 2 vCPU and 4 GB RAM; 8 GB provides more room for image builds. This is an engineering estimate, not measured production sizing or a recommendation for a specific paid Contabo plan.

If using the VPS that hosts the other application, preserve its services, databases, volumes, firewall rules and Nginx virtual hosts. Do not reinstall the server. Check free RAM, disk, ports and Docker subnets before adding LifeOS.

At the domain's authoritative DNS provider, add:

| Type | Name | Value |
|---|---|---|
| A | lifeos | Your Contabo public IPv4 |

Only add an AAAA record if IPv6 is configured and reachable. An incorrect AAAA record can break access or certificate validation. DNS is managed where your domain's nameservers point; buying a VPS does not automatically move DNS.

Connect from Windows PowerShell using your existing SSH account/key:

```powershell
ssh deploy@SERVER_IP
```

For a fresh server, use the initial administrator account to create a regular administrator:

```bash
adduser deploy
usermod -aG sudo deploy
```

Provision your public SSH key in `/home/deploy/.ssh/authorized_keys`, owned by deploy, with directory mode 700 and file mode 600. Test a second SSH session before tightening root/password access. Confirm an unexpected SSH fingerprint through a trusted channel. See [Contabo's initial SSH guide](https://help.contabo.com/en/support/solutions/articles/103000271271-how-do-i-connect-to-my-contabo-server-for-the-first-time-).

The remaining server commands assume the `deploy` account with sudo access.

## 3. Firewall and system packages

Allow TCP 80/443 publicly and your actual SSH port from your management IP where practical. Apply corresponding rules to the Contabo network firewall if enabled. Its [network firewall](https://docs.contabo.com/docs/network-services/firewall/) is separate from the server's OS firewall.

For a fresh server using default SSH:

```bash
sudo apt update
sudo apt upgrade
sudo apt install -y ca-certificates curl git nginx ufw certbot python3-certbot-nginx
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

On a shared server, inspect existing rules instead of changing them blindly. Permit a custom SSH port before enabling a firewall. Do not expose PostgreSQL 5432, PHP-FPM 9000 or container HTTP 8080 publicly.

Install Docker Engine and Compose using [Docker's official Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/). For a fresh installation:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
printf '%s\n' "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker nginx
sudo docker compose version
```

Preserve an existing Docker installation hosting other projects. This guide uses `sudo docker`; joining the Docker group is unnecessary and effectively grants root-level capabilities.

## 4. Upload the project

Prefer a private Git repository containing the source and lockfiles. Commit/push your local source first; it has not automatically been uploaded by preparing this guide.

```bash
sudo mkdir -p /srv/lifeos
sudo chown deploy:deploy /srv/lifeos
git clone YOUR_REPOSITORY_URL /srv/lifeos
cd /srv/lifeos
```

Use a deploy key or credential helper, not a token embedded in the URL. Alternatively transfer the source with SFTP. Include Dockerfile, compose.yaml, deploy/, app/, bootstrap/, config/, database/, public/, resources/, routes/, storage/, artisan, Composer/npm manifests, vite.config.ts and tsconfig.json. Preserve storage subdirectories. For manual transfers, omit generated `bootstrap/cache/*.php` and cached files under `storage/framework/`; retain their directories and `.gitignore` files.

Do not upload the Windows `.env`, `.local/`, node_modules/, vendor/, SQLite files or test credentials. Docker installs dependencies and builds web assets. Include `public/pallete.webp`. The Android source does not need to run on the VPS.

## 5. Production configuration

Create fresh server-only configuration:

```bash
cd /srv/lifeos
umask 077
cp .env.example .env
chmod 600 .env
openssl rand -hex 32
openssl rand -base64 32
nano .env
```

Use the first random value for DB_PASSWORD. Prefix the second with `base64:` for APP_KEY. Store APP_KEY separately in a password/secret manager. Do not regenerate it on later deployments: encrypted journals depend on it.

Set:

```dotenv
APP_NAME=LifeOS
APP_ENV=production
APP_KEY=base64:REPLACE_WITH_GENERATED_BASE64_VALUE
APP_DEBUG=false
APP_URL=https://lifeos.example.com
LOG_CHANNEL=stderr
LOG_LEVEL=warning
DB_CONNECTION=pgsql
DB_HOST=db
DB_PORT=5432
DB_DATABASE=lifeos
DB_USERNAME=lifeos
DB_PASSWORD=REPLACE_WITH_GENERATED_HEX_VALUE
SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
SESSION_ENCRYPT=true
SESSION_DOMAIN=null
QUEUE_CONNECTION=database
CACHE_STORE=database
TRUSTED_PROXIES=172.30.80.0/24
```

The Compose file overrides some settings with these same production values. Environment variables are read when containers are created, so recreate affected containers after configuration changes.

Use a dedicated, known Docker subnet for trusted proxies. Inspect `ip route`, `sudo docker network ls` and `sudo docker network inspect NETWORK_NAME`. If 172.30.80.0/24 is already used, choose another free private subnet and change TRUSTED_PROXIES accordingly.

Create `/srv/lifeos/compose.override.yaml`:

```yaml
networks:
  default:
    ipam:
      config:
        - subnet: 172.30.80.0/24
```

Do not trust `*`. The host proxy below overwrites forwarded headers and the container port stays on loopback.

Check `sudo ss -lntp` for port 8080 conflicts. If occupied by another application, change LifeOS's host port in the server copy of compose.yaml and the Nginx proxy_pass below to the same unused port, retaining the `127.0.0.1:` binding. Do not stop the other application to free its port.

## 6. Build and initialize

```bash
cd /srv/lifeos
sudo docker compose config --quiet
sudo docker compose build
sudo docker compose up -d db
sudo docker compose run --rm app php artisan migrate --force
sudo docker compose run --rm app php artisan lifeos:owner you@example.com --name=Harrison
sudo docker compose up -d
sudo docker compose ps
```

The owner command prompts privately for your password and creates the editable initial records. Production intentionally has no public account-claiming setup form. If an owner already exists, use that account rather than deleting data to rerun setup.

The queue and scheduler are separate services with restart policies. An additional host cron entry for Laravel scheduling is unnecessary when the scheduler container runs. Current reminders are in-app notifications, not external push/email/SMS.

## 7. Nginx and HTTPS

Create a new `/etc/nginx/sites-available/lifeos`, leaving existing virtual hosts unchanged:

```nginx
server {
    listen 80;
    server_name lifeos.example.com;
    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
    }
}
```

Enable and validate the new site:

```bash
sudo ln -s /etc/nginx/sites-available/lifeos /etc/nginx/sites-enabled/lifeos
sudo nginx -t
sudo systemctl reload nginx
```

If that symlink exists, inspect it instead of replacing another site's file. Once DNS and TCP 80/443 work:

```bash
sudo certbot --nginx -d lifeos.example.com --redirect
sudo certbot renew --dry-run
systemctl list-timers | grep certbot
```

Follow the email/terms prompts. See [Certbot's official Nginx instructions](https://certbot.eff.org/instructions) for installation/renewal details. Reuse an existing Certbot installation rather than introducing a competing renewal setup.

If using a CDN/DNS proxy, establish origin TLS first and use end-to-end HTTPS. Avoid a mode that sends plain HTTP to the origin. Laravel production rejects insecure requests; incorrect forwarded headers or TRUSTED_PROXIES can therefore cause an HTTPS-required error even when your browser uses HTTPS.

## 8. Verify deployment

```bash
curl -I https://lifeos.example.com/login
curl --fail https://lifeos.example.com/up
sudo docker compose ps
sudo docker compose logs --tail=100 app web queue scheduler
sudo docker compose exec app php artisan migrate:status
sudo docker compose exec app php artisan schedule:list
sudo docker compose exec app php artisan queue:failed
```

Sign in from desktop and phone. Enter actual examination dates. Verify editable units, tasks/routines, finance calculations, private journals and a reminder outside quiet hours. Do not mistake a healthy `/up` response for verification of every workflow.

Docker/Contabo deployment has not been tested in this workspace. Validate this first deployment in staging or an isolated instance. TEST_REPORT.md documents local application checks; they do not validate the production proxy, certificates or container runtime.

## 9. Backups and updates

The database persists in the `lifeos_postgres-data` volume. Never run `docker compose down -v` during routine operations: that removes database volumes. Changing POSTGRES_PASSWORD in `.env` does not rotate a password inside an already initialized database.

Create a backup:

```bash
cd /srv/lifeos
umask 077
mkdir -p backups
backup_file="backups/lifeos-$(date -u +%Y%m%dT%H%M%SZ).dump"
sudo docker compose exec -T db pg_dump -U lifeos -d lifeos -Fc > "$backup_file"
test -s "$backup_file"
chmod 600 "$backup_file"
```

Encrypt before copying off-site. For example, install age and run `age -p -o "$backup_file.age" "$backup_file"`, choosing a strong private passphrase. Keep that passphrase and APP_KEY separately from backups. Schedule monitored daily backups with retention after initial validation. Server snapshots are useful before updates but do not replace independent encrypted database backups.

Test restoration into a separate empty database, never over live personal data:

```bash
sudo docker compose exec db createdb -U lifeos lifeos_restore_check
sudo docker compose exec -T db pg_restore -U lifeos --exit-on-error --no-owner -d lifeos_restore_check < "$backup_file"
```

If that database exists, choose another disposable name instead of overwriting it. Check restored records and journal decryption in an isolated staging app using the original APP_KEY. Do not start staging workers against live notification data.

For backward-compatible application updates, back up first and review/test migrations:

```bash
cd /srv/lifeos
git pull --ff-only
sudo docker compose build
sudo docker compose run --rm app php artisan migrate --force
sudo docker compose up -d --force-recreate app web queue scheduler
sudo docker compose ps
```

Breaking schema changes need a planned maintenance window and tested rollback. Keep the previous release/image available. Recreate workers and scheduler along with the app so all run the same version. Do not regenerate APP_KEY or remove database volumes.

## 10. Access the complete system on your phone

1. Open your phone's browser and visit `https://lifeos.example.com`.
2. Sign in with your LifeOS account.
3. Use mobile navigation for academics, finance, planner, engineering, spiritual growth and wellness.
4. Choose **Add to Home screen** or **Install app** if your browser offers it. The label varies by browser/device.

The home-screen shortcut opens the website and still needs network access. It does not collect background steps. Your computer's `127.0.0.1:8000` address is not a hosted address; on the phone, localhost means the phone itself.

## 11. Install the Android step companion

The debug APK already exists on this computer:

```text
C:\Users\HarrisonOpondo\Desktop\lifeos\android\app\build\outputs\apk\debug\app-debug.apk
```

Transfer that file privately to the phone, for example using USB. Open it in the file manager and follow Android's installation prompts. If asked, permit installation from that specific source, then disable the permission afterwards. Device/account policies can prevent manual installation; follow those policies.

Alternatively, authorize this computer for USB debugging and run from the project folder in Windows PowerShell:

```powershell
& '.local\android-sdk\platform-tools\adb.exe' devices
& '.local\android-sdk\platform-tools\adb.exe' install -r 'android\app\build\outputs\apk\debug\app-debug.apk'
```

See Android's [hardware-device connection guide](https://developer.android.com/studio/run/device). LifeOS requires Android 9/API 28 or newer; Health Connect and sensor availability still depend on the device.

Connect it:

1. On the hosted website, open **Preferences**, confirm your password and select **Create companion token**. Copy it immediately; tokens expire in 90 days.
2. Open the native **LifeOS** app on the phone.
3. Enter `https://lifeos.example.com` as the server address, paste the token and select **Connect account**. Your account password is not entered into the companion.
4. Select **Grant Health Connect permissions**. Allow step reading and background access if supported. Health Connect needs a source that actually records steps.
5. If necessary, select **Start step sensor tracking**, grant activity/notification permissions and retain its tracking notification. A phone without a sensor needs another step source.
6. Select **Sync now**, then **Refresh connection status**. Check the website's **Activity** page for the device, sync time and steps.

Keep tokens out of chats, repositories, URLs and screenshots. Revoke a lost device through the website. Android can delay background work or stop tracking; uninterrupted real-time monitoring is not guaranteed.

The current APK is a test build, not a Google Play listing, and has no automatic-update service. For regular distribution, generate a signed release APK in Android Studio using **Build → Generate Signed App Bundle or APK** and keep the signing key/password private. Retain that key for future updates; see Android's [release signing guide](https://developer.android.com/build/build-for-release). Moving from debug to a differently signed release can require uninstalling the debug build, clearing its local token/pending data. Sync first, then reconnect after installation.

The APK builds and unit tests pass, but real-phone permissions, walking accuracy, offline retries and battery/background behavior still need device validation.

## 12. Troubleshooting

| Symptom | Check |
|---|---|
| Domain unavailable | DNS A/AAAA, network/OS firewall, Nginx status, certificate |
| 502 error | Container status/logs, PHP-FPM, matching proxy/host port |
| HTTPS-required message or loop | Forwarded headers, subnet/TRUSTED_PROXIES, CDN origin HTTPS |
| Login/419 errors | APP_URL, stable APP_KEY, real HTTPS, secure cookies; retry a fresh browser session after correcting configuration |
| No registration form | Expected in production; use the owner CLI command |
| Reminders absent | Worker/scheduler, quiet hours, failed jobs; external delivery is not configured |
| Android cannot connect | Reachable valid HTTPS domain, token, phone network; not localhost |
| Android 401/403 | Expired/revoked token or device binding; issue a fresh token and reconnect |
| No steps | Data producer, permissions, sensor support, foreground service, device battery policy |
| Old website version | Rebuild images/assets and recreate app/web/queue/scheduler; preserve the database volume |
