# LifeOS architecture

Laravel 13 modular monolith, Inertia 3, React 19, TypeScript, Vite/Tailwind and Recharts. Session-authenticated web routes use CSRF, ownership validation, policies and throttling. No native application or activity API is active. Standard production hosting uses Nginx/PHP-FPM, PostgreSQL, Supervisor and cron.

## Modules and data

Years contain semesters; semesters contain editable units; units own lectures, examinations, topics, study sessions/resources and targets. Historical units can be archived. Explicit semester copying retains original histories. Calendar conflicts are checked before saving commitments or accepted revision proposals. Suggestions respect routines, study hours and Sunday rest.

Projects own milestones, tasks and coding sessions; learning goals own practical topics. Spiritual/wellness records have encrypted prose. Owner-scoped CRUD is declared in config/lifeos.php and config/lifeos-extra.php, with specialized services for finance and scheduling. DomainRecord accepts only server-validated fields and preserves its table/casts on replication.

Financial accounts own immutable signed integer-minor-unit postings. Transfers share batch keys and balance across owned accounts. Debt principal, repayment and savings allocations remain correctly classified. Corrections create compensating entries; unique keys and transactions preserve audit/idempotence. Repayment schedules are plans, not automatic postings.

## Watch totals

Daily steps belong to a user and have a unique (user_id,date) constraint. StepController validates an entered date/count, serializes writes using an owner lock, and replaces existing totals rather than incrementing them. History, dashboard, exports and reports use daily_steps. The migration copies maximum historical source totals without deleting old records. Legacy activity tables remain solely for migration compatibility; old routes/controllers/tokens UI and native source are retired. No automatic collection, watch API or CSV handling is implied.

## Visual analytics

Activity adds lifestyle_days (unique owner/date) and lifestyle_preferences (unique owner). Section-specific updates preserve other check-ins, serialize writes with an owner lock and keep the best set within the recorded total. Meal notes use encrypted casts. Lifestyle records and preferences are excluded from ordinary exports and cascade on account deletion. Activity reads the latest 90 days; charts use actual entries.

Water reminders are explicitly scheduled for the remaining times today in the owner's timezone, stored in UTC and delivered by the existing reminder scheduler/worker with quiet-hour handling. Rescheduling replaces pending occurrences and uses the reminder uniqueness constraint to avoid repeating delivered occurrences. Cancellation removes pending water reminders only. There is no automatic daily recurrence.

The overview puts a seven-day focus chart before operational lists, with selectable revision/coding series, academic stacked bars and finance comparisons. Finance trends aggregate the full selected transaction period, not a paginated subset. Walking charts show gaps for missing days, a goal reference and 14/30/90-day selection. Averages use recorded days only. Reports keep unrelated domains separate. The navy/teal palette, restrained panels, numeric typography and editorial headings carry across responsive and dark layouts.

## Privacy and deployment

The PWA manifest provides regular and maskable PNG icons, standalone display and planner/activity shortcuts. A production-only service worker registration serves a public reconnect page on failed document navigations. Its explicit cache allowlist contains only that page and app icons: authenticated HTML, Inertia data, exports and mutations remain on the network. No offline record database, mutation queue or background phone alarms are provided. The install UI handles browser prompts, dismissal, installed state and Safari instructions.

Shared layouts use rounded white surfaces on a grey canvas, navy/teal accents and pill navigation inspired by the supplied design reference. Mobile layouts add safe-area padding, bottom navigation, a keyboard-accessible drawer, single-column forms and a vertical weekly planner. Tables and month calendars retain contained scrolling.

Private prose is encrypted at rest and excluded from dashboards and ordinary exports. Inertia history is encrypted and cleared at authentication boundaries. Responses are no-store. Sensitive exports require explicit selection and a password. Account deletion clears owned records, notifications and legacy credentials. Production enforces HTTPS and encrypted/secure sessions. Nginx must serve only public/ and forward TLS state to PHP-FPM.

Keep APP_KEY separate from encrypted backups. Queue work runs under Supervisor; schedule:run is invoked once per minute by cron. No containers or APK distribution are required. Actual server deployment, certificate issuance and a production-data recovery exercise remain operational verification tasks.
