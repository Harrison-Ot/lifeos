# Verified test report

Date: 5 December 2026 (Africa/Nairobi). Results describe this local workspace, not production readiness.

## Executed checks

| Check | Verified result |
|---|---|
| Laravel backend, PostgreSQL 18.7 | **33 passed, 433 assertions**, final run 22.732 s |
| Laravel backend, SQLite | **33 passed, 433 assertions**, final run 12.347 s |
| TypeScript | `npm run typecheck` passed |
| Frontend unit tests | Vitest: **2 passed**, exact KES parsing and invalid/unsafe amount rejection |
| Frontend production build | Vite succeeded, 2,466 modules; page splitting enabled |
| Chrome browser workflows | Playwright: **2 passed**, final run 51.0 s |
| PostgreSQL migration verification | All migrations applied, fully rolled back in isolated test database, and reapplied successfully |
| PostgreSQL recovery | `pg_dump -Fc` -> isolated new database -> `pg_restore --exit-on-error`; **54 public tables restored**; disposable restored database removed |
| Android unit tests | **3 passed**, 0 failures/errors, covering initial/reboot/repeated sensor counters |
| Android debug build | `testDebugUnitTest assembleDebug assembleDebugAndroidTest lintDebug`: **BUILD SUCCESSFUL**, final execution 1m 9s |
| Android instrumentation APK | Compiled successfully; tests were **not executed** without a connected device |
| Android lint | No errors; **44 nonblocking warnings**, including KTX/style, deliberate persistent preference commits, pinned dependency updates, target API and Intent-related lint warnings |
| PHP style | `php vendor/bin/pint --format agent`: passed; `.local` tooling excluded from scanning |
| Dependency advisories | Composer: none found; npm: **0 vulnerabilities** |

## Behavioral coverage

Authentication, wrong passwords, private registration policy, localhost-only owner bootstrap, remote bootstrap rejection, production HTTPS rejection, per-user CRUD and foreign-key ownership, archive/restore, historical deletion protection, new semesters, explicit/idempotent semester copying, lecture/recurrence conflicts and adjacent intervals, Sunday-free revision suggestions, recurring task completion, every configured domain resource, encrypted journal storage/dashboard exclusion, learning report ownership/progress, financial idempotence and conservation, transfer rollback, expense/transfer/debt reversal audit, borrowing/partial repayment classifications, invalid overpayment, Android API permissions/retries/overlapping sources/stale uploads/revocation, sensitive export opt-in, quiet hours, reminder rescheduling/cancellation/delivery, and account deletion including notification cleanup.

Browser workflow 1: sign in; create/edit/archive/restore a unit; enter an exam; open mobile planner; toggle dark theme; assert no JavaScript errors. Workflow 2: record an expense; create a private journal entry; verify its title/body are absent from the dashboard; download an ordinary export and verify sensitive records are excluded; inspect month view.

## Corrections made from observed failures

- Replaced Laravel's default Vite entry with the React TypeScript entry; removed unused starter page/style sources and split page/chart bundles.
- Aligned Inertia client/server major versions. Updated vulnerable development test dependencies; advisory checks subsequently passed.
- Fixed runtime-table model mass assignment and replication to retain each resource's table/casts.
- Set PostgreSQL connection timezone to UTC after PostgreSQL exposed timestamp, recurrence and stale-upload differences hidden by SQLite.
- Wrapped historical deletion in a nested transaction/savepoint so a rejected foreign-key deletion does not poison the surrounding PostgreSQL transaction.
- Moved opening balance history checks inside the owner lock; preserved immutable ledger reversals and repayment audits.
- Prevented token reuse after revocation and eliminated account resurrection caused by logging out after deleting the user.
- Kept private exports behind explicit selection and a valid CSRF token; encrypted Inertia history and cleared it at authentication boundaries.
- Distinguished queued/delivered reminders, and removed associated pending reminders when events are completed/cancelled/deleted.
- Installed compile SDK 36 after the Health Connect library rejected SDK 35.
- Corrected browser test navigation races and ambiguous locators. The final workflows pass.

## Artifacts

- Debug companion: `android/app/build/outputs/apk/debug/app-debug.apk`.
- Instrumentation APK: `android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk`.
- Android unit XML: `android/app/build/test-results/testDebugUnitTest/`.
- Android lint HTML/XML: `android/app/build/reports/lint-results-debug.*`.
- Build log: `.local/android-verification.log`.
- Browser screenshots: `.local/dashboard-desktop.png`, `.local/planner-mobile.png`, `.local/planner-dark.png`.
- Disposable browser database/credentials/export and recovery archive are under ignored `.local/`, not source control or the application database.

## Unverified and operational limitations

`adb devices` returned an empty list. Instrumentation tests, Health Connect permissions and records, sensor behavior, step accuracy, midnight/reboot, offline process death, Keystore behavior on hardware, battery restrictions and actual background walking are therefore unverified. The native test APK compiling does not prove these behaviors. WorkManager timing is approximate; step sources can be absent; maximum-source daily totals may undercount complementary sources; distance uses an estimated stride.

Docker is unavailable: Dockerfile/Compose/Nginx definitions are prepared but not built or deployed. Production TLS/proxy setup, release signing, live credentials, production performance, other browsers, and a recovery drill using actual encrypted personal data plus APP_KEY remain unverified. The backup test used the isolated test database, not personal production data.

Notifications are queued in-app database notifications; no external push, email or SMS delivery is configured. A worker and scheduler must run. The PWA manifest does not cache private pages offline. No production-ready or complete real-device claim is made.
