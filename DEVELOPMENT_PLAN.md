# LifeOS development plan

## Current scope (5 December 2026)
Standard Laravel + Inertia + React + TypeScript web application with PostgreSQL. User explicitly retired container hosting and the Android companion. Step totals are manually copied from an itel watch. Recharts and an editorial premium interface replace the previous card-heavy overview.

## Verified baseline retained
- [x] Authentication, private owner setup, authorization and encrypted prose.
- [x] Dynamic academic management, semester copies, revision suggestions and conflicts.
- [x] Planner, routines, task recurrence and reminders.
- [x] Engineering projects, learning and coding records.
- [x] Spiritual/wellness modules and private journals.
- [x] Integer ledger, accounts, transfers, budgets, savings and debt audits.

## Current revision
- [x] Remove native source, activity API, pairing/token controls and companion dependency.
- [x] Remove container files and replace hosting documentation with Nginx/PHP-FPM/Supervisor/cron instructions.
- [x] Add daily watch totals, unique per user/date, with correction/deletion and historical data migration.
- [x] Connect manual totals to overview, reports, exports and account deletion.
- [x] Replace overview with dominant focus, academic and financial Recharts views.
- [x] Add walking chart periods, goal line, zoom brush and recorded-day metrics.
- [x] Add full-period financial trend chart and enlarge report visualizations.
- [x] Apply restrained navy navigation, palette accents, editorial typography and simpler copy.
- [x] Backend/PostgreSQL: 40 passing tests, 528 assertions on each database. Frontend checks/build pass. See TEST_REPORT.md for browser verification.
- [x] Inspect desktop/mobile chart screenshots; revised spacing, navigation and isolated-day chart markers.
- [x] Add strength and hydration gauges, best-set history, meal portions and weight trends with editable targets.
- [x] Add source-linked adult strength, nutrition, hydration and recovery guidance; distinguish total repetitions from a single set.
- [x] Encrypt meal notes, restrict sensitive exports, enforce ownership and validate partial updates.
- [x] Add optional water-break scheduling for today's remaining times and cancellation.

## Operational tasks
- [x] Apply the new reference image to shared surfaces, navigation, typography and the chart-led overview.
- [x] Add a PWA manifest, PNG/maskable/Apple icons, install help and a public offline fallback.
- [x] Improve mobile navigation, safe-area spacing, forms, dialogs and weekly planner layout.
- [ ] Deploy on the user's actual Contabo host and configure its real domain/TLS.
- [ ] Verify Supervisor/cron and production backups on that host.

## Preservation and limits
Existing source activity totals are copied into daily_steps. Historical migrations and inactive legacy tables remain to preserve safe upgrades; no personal activity history is intentionally deleted. Missing days are not fabricated. Watch values are entered by the user; no device synchronization or CSV import is implemented. No aggregate personal-worth score is shown.

## Next executable task
Open the local web app, enter actual watch totals, and follow the standard hosting guide when a Contabo deployment is requested.
