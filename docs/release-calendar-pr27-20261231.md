# Calendar / volume PR #27 continuation — 31 December 2026

- Approved development only; a separate explicit approval is required before merge/deploy.
- Current production baseline: 789b3821ed4cd61470f7f0992a41602c6daeb705. Original PR #27 is diverged and remains open; do not merge the old branch wholesale.
- Ported status labels, accessible markers, hollow planned/in-progress dots, kg/lb display and week-start preference. Monthly total excludes future dates, consistent with the weekly completed count. Existing inferred-rest behavior (no dot) and external-volume definition for the day panel remain; no workout, XP, Auth or database schema changes.
- Preserved latest coach assignments, post-9 December theme changes and static-only service worker logic; bumped only the affected version strings.
- Tests: local npm test passed existing 9/9 suites and 50 node tests; the new calendar file has six passing tests (status, kg/lb, historical Dips, week start, month/leap date/data preservation, asset and mocked offline/cache upgrade checks).
- Browser fixture test added for Chromium and WebKit, 320/390/430px across three existing themes; local browser executables unavailable. CI checks and physical iPhone Safari/PWA, real authenticated Supabase / device-to-device tests remain pending.
- No production mutations. Next: check CI on the replacement PR, review changes and obtain explicit release approval.
