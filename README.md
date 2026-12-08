# LifeOS

A private Laravel 13 / Inertia 3 / React 19 / TypeScript application for academics, planning, engineering, spiritual growth, wellness, walking and manual KES finances. PostgreSQL stores application data. Recharts drives the overview, financial trends, reports and walking history.

The interface uses the supplied palette in public/pallete.webp: teal #229EBD, navy #023048, yellow #FFB702, sky #8FCAE6 and orange #FB8600.

## Local development

PHP 8.4, Composer, Node and PostgreSQL are configured on this workspace. The ignored portable PostgreSQL instance uses localhost port 5433.

```powershell
powershell -File tools/start-postgres.ps1
composer install
npm.cmd ci
php artisan migrate
npm.cmd run build
php artisan serve --host=127.0.0.1 --port=8000
```

Open http://127.0.0.1:8000. First-time owner setup is available only from localhost when no user exists. No default password is provided. On another development machine copy .env.example to .env, configure PostgreSQL and run php artisan key:generate before migrations. Never regenerate the key on an existing personal database.

For asset development run npm run dev. In separate terminals, run php artisan queue:work --tries=3 and php artisan schedule:work for reminders.

## Application modules

- Academics: editable years/semesters/units, archive/restore, lecture/exam schedules, topics/past papers/resources, revision sessions/targets, explicit semester copying and conflict-aware suggestions.
- Planner: weekly/monthly calendar, tasks, recurring tasks, editable routines/check-ins and reminders.
- Engineering: projects, milestones/tasks, learning topics/exercises and coding session minutes.
- Spiritual growth/wellness: prayer, reading, goals, sleep/mood/exercise records and encrypted private prose. Journal content is excluded from dashboard previews and ordinary exports.
- Walking: read your itel watch and manually save one step total per date. Editing the date's total replaces it. Daily goals, selectable 14/30/90-day history charts and recorded-day averages use actual entries. Missing days remain gaps, not assumed zero. There is no automatic device synchronization, pairing, CSV upload or native companion.
- Activity also records push-ups across sets, best single set, squats, plank time, moderate aerobic minutes, water, meal portions and optional weight. Recharts gauges compare recorded values with editable personal targets; they are not clinical fitness grades. Food and weight guidance links to its sources. Meal notes are encrypted and health records require the sensitive export option.
- Water-break times are editable. Explicitly schedule today's remaining breaks as in-app reminders; the queue worker and scheduler must run. Scheduling again avoids duplicate occurrences, and pending water reminders can be cancelled. Future days require scheduling again.
- Finance: accounts, income/expenses/transfers, category budgets, savings allocations, borrowing/lending, repayment schedules and compensating ledger reversals. Money uses integer minor units; transfers/debt principal are excluded from earned income/expense reports.
- Reports: separate academic, project, learning, wellbeing and walking views. Charts use stored data; no invented progress or combined personal-worth score.

## Hosting

See [CONTABO_HOSTING_GUIDE.md](CONTABO_HOSTING_GUIDE.md). Standard Nginx + PHP-FPM deployment, PostgreSQL, a Supervisor queue worker and one cron scheduler entry. Vite builds static assets; a Node server is not needed in production. Prepared examples are deploy/lifeos.nginx.conf and deploy/lifeos-worker.conf; replace the domain, paths and PHP socket/binary for your host.

The production owner command is php artisan lifeos:owner you@example.com --name=Harrison. Production requires HTTPS, APP_DEBUG=false, secure/encrypted sessions and a stable APP_KEY. Serve only public/. Protect .env, restrict runtime write permissions to storage/bootstrap/cache, encrypt database backups and keep APP_KEY separately. The Contabo configuration has not been executed on a live VPS.

Access the full system in your phone's browser at your hosted HTTPS domain; add it to the home screen if offered. No APK or companion token is required.

Use **Install app** in the top bar for a browser installation prompt where supported, or installation instructions. On iPhone, open Safari and choose Share → Add to Home Screen. The installed app uses the same account and requires internet for records. Its service worker caches only a public offline page and icons; private pages, exports and form submissions are not cached or queued. Localhost supports development installation; an ordinary HTTP LAN address does not. Test final installation on your hosted HTTPS domain.

## Checks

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

The PostgreSQL helper uses the isolated lifeos_test database and the ignored local credential file. Browser tests use a separate .local/e2e.sqlite database and disposable credentials, not the application owner account. See TEST_REPORT.md for current executed results.

## Database transition

The daily_steps migration preserves existing historical step totals by copying the maximum source total per user/date. Old activity/device/token tables remain for migration compatibility; their API/controllers and Android source were removed. Fresh and upgraded databases share the same migration history. Rolling back daily_steps deletes newly entered watch totals, so prefer forward fixes and backups in production.

See ARCHITECTURE.md and DEVELOPMENT_PLAN.md for architecture, verified work and operational limits.
