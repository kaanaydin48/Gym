# Kas Anatomisi V1 — development checkpoint

User-approved choices: minimal schematic, detail dialog from Hacim Akışı, completed set count, front/back together, weekly default, full exercise details. Release approval is separate.

- Based on deployed main d1069ff8895db581c9072772072ae172af01f780. No database, Auth, XP, program, or workout record writes.
- Read-only aggregation includes completed workouts in independent selected period and valid sets from workout metrics. Each counted once by stored primary group; aliases and unmapped groups retained. Existing “Ön kol” catalog convention means Biceps; explicitly identified forearm labels are separate. Broad leg region is not subdivided into measured individual muscles.
- Original schematic, not medical anatomy or a measure of hypertrophy/recovery. Relative color by sets in selected period; zero set is neutral. Front/back and accessible region list share selected detail. Charts and set details are generated from existing records, not estimated muscle activation.
- A small Kas haritası button is added to Hacim Akışı header; no independent home card. Four period controls and movement detail expansion. Updated version strings and optional module loading preserve existing app on module load failure.
- Local npm test: 9/9 legacy suites and 61/61 Node tests including five new anatomy tests. Browser fixture tests added for Chromium/WebKit, three widths and three themes; local executable unavailable. Real physical iPhone and real Supabase session not verified.
- Next: wait for CI; request explicit approval before merging. No production deployment.
- First GitHub browser run: Chromium 9/9 and first three WebKit combinations passed; WebKit 390 px Classic White overflow failed. Scoped dialog/grid sizing hardened and browser diagnostics improved; rerun required.
