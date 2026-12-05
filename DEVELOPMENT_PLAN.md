# LifeOS development plan

Updated: 5 December 2026, Africa/Nairobi.

## Objective
A private daily-use Laravel/Inertia/React application and Kotlin activity companion. Academic planning has priority. No invented examinations, lectures, transactions, journal entries or step counts are included in the application database. Initial units, routines, empty accounts and categories are editable defaults created only for the chosen owner.

## Decisions and data relationships
- Laravel 13 modular monolith, Inertia 3, React 19, TypeScript, Tailwind 4, Recharts and Vite; PostgreSQL 18.7 locally. Session-based web authentication and scoped, expiring Sanctum Android tokens.
- All domain records belong to users. Years -> semesters -> units -> lectures, examinations, topics, sessions, resources and revision targets. Explicit semester copying preserves historical records.
- Calendar events, recurring lectures/exams/revision and routines supply occupied time. Revision proposals rank exam proximity, difficulty, unfinished topics and study history. Accepting goes through the same server conflict checks as manual scheduling. No compulsory Sunday suggestions.
- Integer KES minor units, immutable ledger rows, paired transfers, debt principal/repayment classifications, idempotency keys, compensating reversals and row locks. Savings allocations are separate from account movement. Repayment schedules are plans, not automatic cash postings.
- Activity uploads replace timestamped cumulative source/day snapshots. A maximum daily source total avoids adding overlaps. Different devices/sources are not summed; complementary sources can therefore be undercounted.
- Sensitive prose uses encrypted casts; encrypted Inertia history and no-store responses reduce browser persistence. Explicit opt-in is required for sensitive exports. Generic queued database notifications respect quiet hours.
- Foreign keys, owner validation, indexes, unique keys and PostgreSQL CHECK constraints protect data. PostgreSQL connections explicitly use UTC. Default presentation is Africa/Nairobi and KES. SQLite is only a test/browser-fixture database.

## Phase 1 — Foundation
- [x] Laravel, PostgreSQL, Inertia, React, TypeScript, Tailwind and Vite installed with lockfiles.
- [x] Localhost-only first-owner setup and private CLI owner creation; no public registration or default password.
- [x] Secure login/logout, hashing, session regeneration, CSRF, rate limiting and production HTTPS enforcement.
- [x] Responsive shell, mobile navigation, themes, real-data dashboard and supplied palette.
- [x] Authentication, ownership, setup-access, frontend type/build and browser checks executed.

## Phase 2 — Academics
- [x] Academic years/semesters; dynamic unit CRUD; archive/restore; confirmed deletion with historical FK protection.
- [x] Seven initial units seeded as editable records, never immutable application constants.
- [x] One-time/weekly lectures, editable venues/times, cancellation/rescheduling and conflict checks.
- [x] Exams, countdowns, preparation statuses and configurable automatic reminders.
- [x] Topics/confidence, completion, past papers, resources, revision sessions/minutes and targets.
- [x] Proposed revision times with accept/edit/reject; explicit semester copy with optional shifted lecture schedules.
- [x] CRUD, semester, archive, conflict and browser workflows verified.

## Phase 3 — Planning
- [x] Weekly/monthly calendar, commitments, categories, priorities, deadlines and tasks.
- [x] Daily/weekly task recurrence creates the next occurrence once when completed.
- [x] Editable routines, protected default study hours and daily completion controls.
- [x] Manual and event/deadline reminders; quiet hours; generic notification previews.
- [x] Schedule conflict, Sunday exclusion, recurrence and monthly calendar checks executed.

## Phase 4 — Engineering
- [x] Projects, repositories, technologies, notes, statuses, milestones and tasks.
- [x] Learning goals, weekly targets, topics/resources, exercises and completion.
- [x] Coding session minutes, project progress and separate learning/project reports.
- [x] Resource CRUD and learning report ownership/progress checks executed.

## Phase 5 — Spiritual growth and wellness
- [x] Prayer entries, Bible plans/records/references, spiritual goals and private reflections.
- [x] Wellness sleep/mood/exercise/optional urge entries, habits, triggers and coping records.
- [x] Encrypted journals and notes, no dashboard journal previews, explicit sensitive export selection.
- [x] Supportive language and separate domain trends, with no moral-worth/productivity score.
- [x] Encryption, CRUD, privacy and browser export checks executed.

## Phase 6 — Android fitness
- [x] Kotlin companion, Health Connect aggregated reads and background permission/feature checks.
- [x] Optional permission-gated foreground step sensor, reboot baseline and unsupported-device messaging.
- [x] WorkManager periodic/manual sync, persistent snapshot queue, retry/backoff and Keystore tokens.
- [x] Registration, synchronization, daily/history/status, revocation and deletion APIs.
- [x] Backend idempotence/overlap/stale-record/access tests and three Android counter unit tests pass.
- [x] Debug APK and instrumentation-test APK built; Android lint has no errors.
- [ ] Execute instrumentation tests on an authorized device/emulator; `adb devices` currently lists none.
- [ ] Physical walking, permissions, midnight/reboot, process death and battery restrictions verified on a real phone.

## Phase 7 — Finance
- [x] Accounts/categories, convenient manual income/expense/transfer entry and filtered date-range reports.
- [x] Budgets/overspending display, savings goals/allocations, borrowing/lending and partial repayments.
- [x] Editable installment plans with reminders; plans do not alter ledger balances.
- [x] Exact minor-unit arithmetic, transactional transfers, request idempotence, audit/reversals and debt reversal safety.
- [x] Financial integrity/ownership calculations, resource CRUD and browser expense entry verified.

## Phase 8 — Analytics and notifications
- [x] Real-data dashboard, academic/coding charts, separate learning/project, wellness and fitness reports.
- [x] Database notifications through Laravel queues/scheduler, quiet hours and generic content.
- [x] Reminders follow scheduled event changes; delivery state changes only after the notification channel sends.
- [x] Notification timing/privacy/delivery tests and date-range report checks executed.
- [ ] External push/email/SMS transport is not configured; initial delivery is in-app.

## Phase 9 — Verification and deployment preparation
- [x] Backend suites on SQLite and PostgreSQL, React type checks, frontend unit tests and production build.
- [x] Browser workflows for academics, finance, private journals/export, mobile navigation, themes and month view.
- [x] PostgreSQL forward migration, rollback/reapply and an isolated backup/restore check.
- [x] Composer/npm advisory audits and Android unit/build/lint checks.
- [x] README, architecture, test report, local launch helpers, Docker/Nginx/Compose deployment definitions.
- [ ] Build/test containers on a Docker-enabled host; Docker is unavailable here.
- [ ] Release signing, real-device verification, actual TLS deployment and production backup/key recovery drill.
- [ ] Production load/performance and cross-browser/device validation beyond local Chrome.

## Current phase and verification state
Phase 9. Web core and Android debug build are implemented; final web regression, database recovery, Android build/unit/lint and advisory checks have passed after privacy hardening. TEST_REPORT.md records actual results. This is not a claim of production readiness or physical-device verification.

## Next executable tasks
1. Review the final test report and run any failed check before changing functionality.
2. Open http://127.0.0.1:8000 and choose the owner account; enter real exam dates.
3. Connect an authorized Android device, configure a reachable HTTPS backend, install the debug APK and run `python tools/build_android.py connectedDebugAndroidTest`.
4. Execute the documented device scenarios, then test deployment containers/TLS on a suitable host.

## Known limits
Android background collection is platform-controlled, daily maximum-source selection can undercount complementary sources, and distance is estimated. Native lint contains nonblocking style/dependency/target warnings. Reminders need a running worker and scheduler; external delivery is not configured. No real-world financial import, M-Pesa SMS reading or bank sync is implemented, as requested. PWA manifest is included without caching private pages for offline use. Container deployment and real-device behavior remain unverified.
