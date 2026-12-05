# LifeOS — Personal Growth & Productivity

Contabo deployment and phone access: see [CONTABO_HOSTING_GUIDE.md](CONTABO_HOSTING_GUIDE.md) for server setup, HTTPS, backups, upgrades and Android companion installation.

Private Laravel 13 + Inertia React/TypeScript workspace for academics, planning, engineering, spiritual growth, wellness, activity and manual KES finances. The interface uses the supplied `public/pallete.webp`: teal #229EBD, navy #023048, yellow #FFB702, sky #8FCAE6 and orange #FB8600.

## Start on this Windows workspace

PHP 8.4, Composer and Node are on PATH. A portable PostgreSQL instance has been initialized under ignored `.local/` and uses port 5433, bound to 127.0.0.1. Its generated password is only in ignored local configuration.

```powershell
powershell -File tools/start-postgres.ps1
php artisan migrate
npm.cmd run build
php artisan serve --host=127.0.0.1 --port=8000
```

Open http://127.0.0.1:8000. When no owner exists, localhost-only setup asks you to choose your own email and password. No default password is installed. It creates seven editable units, a semester, editable routines, empty financial accounts and categories. Add your actual exam dates; none are invented.

Keep these running in separate terminals for reminders:

```powershell
php artisan queue:work --tries=3
php artisan schedule:work
```

For frontend development, run `npm.cmd run dev`. To work elsewhere, install PHP 8.3+ with PDO PostgreSQL, mbstring, XML/DOM, ctype, curl, fileinfo, openssl, tokenizer and zip; Composer; Node 22.12+; and PostgreSQL. Run `composer install`, `npm ci`, copy `.env.example` to `.env`, configure database credentials, run `php artisan key:generate`, `php artisan migrate`, and build assets. Production owner creation uses `php artisan lifeos:owner you@example.com --name=Harrison`, which prompts privately for a password. Web setup is disabled outside local environments and after an owner exists.

## Everyday workflows

- Academics: use the module tabs to manage years, semesters, units, lectures, examinations, topics, resources, revision sessions and targets. Archive units with history. New semesters do not require code changes. Semester copying is explicit; optional lecture copies shift by semester start dates and fail atomically on a conflict.
- Planner: weekly/monthly commitments, recurring lectures/events, editable tasks and routines. Completing a recurring task creates its next dated occurrence once. Suggestions use exam proximity, difficulty, incomplete topics and completed study minutes; they respect existing calendar events, lectures, routines, configured study hours and Sunday rest. Accept, edit or reject each proposal. A confidence rating on a topic identifies weak topics.
- Engineering: projects, technologies, repository URLs, milestones, tasks, learning goals/topics/exercises and recorded coding minutes. Reports show actual stored progress.
- Spiritual/wellness: reading plans and records, prayer entries, spiritual and habit goals, sleep/mood/exercise check-ins, triggers, coping strategies and journals. Private prose is encrypted; dashboard props contain none of it. Reports expose only explicitly opened trend fields, never journal bodies.
- Activity: create a 90-day token in Preferences, connect the Android companion, grant relevant permissions, and sync. The web app shows daily history, step goals, estimated distance and device status. Revoke access and delete activity from Preferences/Activity.
- Finance: accounts, income, expenses, transfers, budgets, savings allocations, borrowing/lending and partial repayments share one ledger. Enter amounts as KES; storage uses integer cents. Transfers and debt activity are excluded from earned income/expenses. Reversals create compensating entries. Reverse debt repayments before reversing their principal. Savings allocations track goals and do not move account money; use a transfer when money actually moves.
- Reminders: manual reminders are editable in Planner. Scheduled events default to 30 minutes' notice, examinations to 24 hours; set 0 to disable. Quiet hours delay delivery. Notifications are in-app and generic; external push/SMS/email transport is not configured.
- Preferences: timezone, date/time style, step goal, quiet hours, study hours, token creation, explicit sensitive export and account deletion. Exports are plaintext downloads; store them privately.

## Tests and verification

```powershell
php artisan test
python tools/test-postgres.py
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright test
php vendor/bin/pint --format agent
composer audit
npm.cmd audit
```

`php artisan test` uses isolated in-memory SQLite. `tools/test-postgres.py` targets the dedicated local `lifeos_test` database, never the application database; it requires the ignored portable PostgreSQL credential file. Browser tests create an isolated `.local/e2e.sqlite` and generate disposable login credentials in `.local/e2e.json`. They run Chrome at port 8001. These fixtures do not create an owner in the application database. Screenshots are saved under `.local/`.

See TEST_REPORT.md for executed checks and remaining platform limits. See DEVELOPMENT_PLAN.md for verified progress and pending work. A passing browser/build test does not establish production or physical-device readiness.

## Android companion

Open `android/` in Android Studio, use JDK 17 and SDK 36 (target SDK 35), and build the debug variant. Kotlin source includes Health Connect aggregate reads, feature/permission checks, optional step-counter foreground service, WorkManager background/manual sync, a persistent daily-snapshot queue and AES-GCM token encryption with Android Keystore. No credentials are embedded.

Use an HTTPS LifeOS URL reachable from your phone, not its own localhost. Create a token from the web Preferences screen and paste it into the companion. The Android app registers its own stable device key. Grant background Health Connect reads only if supported. Health Connect requires a producer of step data; otherwise enable the sensor service on a phone that has a step counter.

WorkManager is periodic, not continuous real-time execution. Sensor collection uses a visible foreground notification, can be stopped by Android, and starts from an observed baseline. It can miss steps before startup or while stopped. Reboots reset the baseline. LifeOS chooses the largest daily source total instead of adding overlapping sources; this avoids duplicates but can undercount complementary sources. The 0.75 m per-step distance is only an estimate. See android/README.md for build/device validation details.

## Deployment

Deployment files are provided, but no production deployment has been executed. Docker is not installed in this environment, so container images must still be built and tested in deployment infrastructure.

Use a dedicated PostgreSQL role/database, a strong password, `APP_ENV=production`, `APP_DEBUG=false`, a stable generated `APP_KEY`, `APP_URL=https://...`, `SESSION_SECURE_COOKIE=true`, `SESSION_ENCRYPT=true`, database queues/sessions, and a TLS reverse proxy. Set `TRUSTED_PROXIES` to the actual proxy IPs/CIDRs; do not trust arbitrary internet clients. Production rejects insecure application requests. Serve only `public/`. Restrict database exposure, filesystem permissions and health endpoints.

The optional `compose.yaml` defines PostgreSQL, PHP-FPM, Nginx, a queue worker and scheduler. Nginx is bound to localhost:8080 for a local TLS reverse proxy. Build using `docker compose build`, start services, run `docker compose exec app php artisan migrate --force`, create the owner using the command above, and run `php artisan config:cache` / `route:cache` / `view:cache` in a deployment-specific build/start procedure. Restart queue workers after a release. Do not use Laravel's development server for production.

## Backup and recovery

Use `pg_dump --format=custom` for the database and encrypt backups before uploading them anywhere. Back up `APP_KEY` separately in a secure secret manager; encrypted journals cannot be recovered without it. Keep `.env`, tokens and backup archives out of source control. Restrict backup file access, retain versioned backups, and periodically restore into a separate database using `pg_restore` before trusting a recovery process. Copy any future private uploaded files separately; no upload workflow is currently enabled. Test an actual restore and key recovery before production use. Application account deletion removes active database records; separately manage retention and deletion in backups.

## Technical references

- Laravel/Inertia starter architecture: https://laravel.com/php/docs/13.x/starter-kits
- Android aggregation and deduplication: https://developer.android.com/health-and-fitness/health-connect/aggregate-data
- Android background read permissions: https://developer.android.com/health-and-fitness/health-connect/read-data
- Health Connect stable client: https://developer.android.com/jetpack/androidx/releases/health-connect
- Portable PostgreSQL: https://www.enterprisedb.com/download-postgresql-binaries
