# Shared learner appearance

## Scope and maintenance

This repository contains static academy templates, not an authenticated student-dashboard application. The implementation lives in the shared academy shell so a learner preference cannot disappear on a deep route. Both the desktop profile dropdown and mobile drawer contain a localized dark-theme switch. Existing local-demo disclosures and sign-in behaviour are unchanged.

All 724 shell pages (362 routes × two languages) use the same assets. The family hub, standalone type specimens and printable PDF/HTML companions are separate experiences without the academy navbar; these retain their original presentation. Artwork and deliberate brand palette samples also retain their authored colours.

Sources:

- `shared/lib/site.mjs`: menu, switch, early script, bundled CSS and localized asset copies.
- `shared/js/appearance.js`: before-paint preference resolution and delegated interaction, cross-tab updates and OS preference changes.
- `shared/css/appearance.css`: semantic surfaces, explicit theme-specific exceptions, logical-direction switch and crossfade styling.
- `shared/locales/ar.json`: Arabic control labels.
- `shared/js/core.js`: shared runtime performance improvements.

Use `data-color-mode`, not `data-theme`, for appearance. The latter identifies the academy design. Add new UI surfaces using `--bg`, `--surface`, `--surface-alt`, `--ink`, `--ink-2`, `--ink-3` and `--line`; avoid inline literal backgrounds. Keep intentional inverse/illustration palettes paired with their text colours. New academy routes automatically inherit the controls. Rebuild all themes after source edits.

## Preference contract

`wa-color-mode` stores only `light` or `dark`, shared by the academy themes on the same origin. Invalid values are ignored. Without an explicit choice, the OS dark preference is followed and Aero keeps its original night-mode default. A learner choice wins over OS changes. Storage denial never prevents switching. The preference is browser-local, not tied to an account; cross-device synchronization requires a real backend.

The small external script runs before stylesheet discovery. It changes a root attribute without reading geometry. Page markup and content are never rebuilt on a theme change. Supported browsers crossfade a root snapshot for 160ms; reduced-motion or unsupported browsers apply the change immediately. No wildcard per-element transitions, inversion filters on content, new runtime dependencies, network API calls or analytics are introduced.

## Performance decisions

- Strip CSS comments and collapse whitespace at build time; source CSS remains readable. In the checked build, gzip CSS fell from 21,975 → 20,825 bytes (Nova), 21,332 → 20,090 (Atelier), 22,080 → 20,987 (Aero), and 22,514 → 20,918 (Folio), despite adding appearance coverage. Measurements use Node gzip defaults, comparing the branch base to the generated result.
- Index filter text/tags/numbers once; normalize each query once; reuse sorted order until the sort changes; use a Set for visible membership. Searching no longer removes/re-appends all catalogue cards. Hidden attributes are written only when changed.
- Cache each tabset's panels; avoid document-wide panel discovery per selection.
- Use one outside-click and Escape handler for dropdowns and an open-menu registry rather than handlers/scans per dropdown. Cancel hover timers on explicit close to prevent Escape being undone by pending hover intent.
- Coalesce carousel scroll handling to one pending animation-frame update per rail.
- Preserve existing lazy images, local fonts, visible-scene motion control and reduced-motion handling. Avoid aggressive content-visibility on classrooms because it can disrupt anchors and focus.

The structural budget checker now counts the appearance script **alongside** the main bundle, rather than accidentally measuring whichever JS file appeared first. Arabic budgets count it too. Existing CSS/JS limits were not raised.

## Verification recorded 2026-11-28

- `npm test`: 32 unit/build tests, complete structural checks, all bilingual route/asset/localization and existing byte budgets passed. The new exhaustive shell test checks 724 pages for both switches, translated labels, early initialization and valid matching script assets.
- `npm run test:appearance`: 104 representative bilingual route samples across all four themes, including classroom, course, saved, catalogue, forms, home, pricing and other available top-level views. All sampled dark-mode axe colour-contrast checks passed. Also checks keyboard activation/Escape/focus restoration, mobile switching, persistence, cross-tab synchronization, denied storage, absence of runtime errors and zero catalogue-card moves during search.
- `WA_QA_SUITE=interactions npm run test:browser`: 50 existing interaction checks passed, zero runtime/request failures.
- `WA_QA_SUITE=routes npm run test:browser`: 367 route checks, 116 axe scans, zero violations/runtime/request failures. This existing suite checks English route families under their normal default presentation.
- Additional light-Aero contrast smoke checks passed for saved, courses, contact, library and about pages.
- `WA_PERF_RUNS=1 npm run test:perf`: all eight theme/language samples passed the existing mobile lab thresholds. Observed home-page LCP was 1,004–1,492ms with CLS 0, at 390×844, 4× CPU slowdown, 150ms RTT, 1.6Mbps download, cold HTTP cache. This is **one sandbox sample per edition**, not a statistically robust before/after timing comparison, Lighthouse certification, field CWV or measured INP. The report also records nonzero long-task blocking; no claim of eliminating all main-thread work is made.

Optional browser dependencies are installed outside the product in ignored `.cache/qa`. Start `npm run serve` before browser checks. Temporary reports and screenshots remain in ignored `.cache/`, not generated product assets.
