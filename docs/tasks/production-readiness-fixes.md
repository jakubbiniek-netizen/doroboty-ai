# Production readiness fixes (preparation stage)

## Intent and acceptance

Close the agent-fixable gaps found by the first production-readiness audit (docs/production-readiness.html) before the first Netlify deployment. Decisions recorded with the instructor on 2026-12-20: Netlify Free, up to ~50 participants, problems reported on the course channel, no in-app multi-tab warning (instruction only, accepted risk), no external error collection.

Acceptance:

- `./scripts/verify` no longer fails on Windows checkouts because of CRLF line endings (`.gitattributes` with LF).
- Vite updated to a patched 7.x release without `--force`; `npm audit --omit=dev` stays clean.
- `netlify.toml` builds with `npm run build`, publishes `dist`, pins the project Node version; README documents the release rule (main after green CI), a post-deploy smoke check with a rollback condition, and an outage recovery plan.
- Settings states "one editing tab" and how to report a problem; the participant guide describes problem reporting. Existing panel anatomy and styles are reused (no new visual treatment).
- Company logos resized from 1254 px to 240 px PNGs (displayed at 56/80 px) to reduce transfer against Netlify's credit limit; same file names and URLs.
- The comparison table no longer claims a fresh application was "sent before" project cards were introduced.
- FEATURES.md updated for the Settings and comparison-table text changes.

Out of scope: deployment, commits, installing Playwright Chromium (instructor action), any other UI change.

## Validation

Run on Windows 11 with Node 26.15.1 (the machine's installed Node; .nvmrc asks for 24) on 2026-12-20:

- `.gitattributes` added and tracked files re-checked out: `git ls-files --eol` shows 209 `w/lf`, 63 binary.
- `npm audit fix` (no `--force`): Vite 7.3.7 → 7.3.8 and transitive updates in package-lock.json; `npm audit` and `npm audit --omit=dev` both report 0 vulnerabilities. npm warned that the esbuild postinstall script is not covered by allowScripts; the build still succeeds.
- `./scripts/verify` still exits 1 on this machine: format:check now passes, then design-system:check stops at its explicit "Use Node 24" guard. Ran the remaining steps individually: verify-kit hashes OK, format:check, lint, typecheck, unit tests (36/36), verify:packet and build pass; kit tests 6/6 via `node --test`. test:e2e: 34 failed because Playwright Chromium is not installed (instructor action). Full gate not proven locally; CI on Node 24 remains the authority.
- Prettier now ignores the generated docs/production-readiness.html. A stray root `.vite/` dependency cache written by the already-running dev server during the dependency update was removed.
- Logos: 25 PNGs 1254→240 px, 12.79 MB → 0.53 MB; dist 16 MB → 2.4 MB. Note: the current fixtures do not render these generated logos (no matching company slugs), so participant transfer was not actually affected; the gain is in deploy size.
- Browser check on `npm run preview` (port 3107): Settings shows the one-tab sentence and a "Zgłoś problem" panel with the same computed panel styles (1px ink border, 24px radius, 28px padding, Geist Serif 32px H2) at 1024px and 375px, no horizontal overflow; static text only, no new interactive controls. Comparison table shows "Brak karty projektów w tym zgłoszeniu." Main journey repeated: Anna applied to "Wyszukiwarka dokumentów", Karolina's list went from 5 to 6 applications; a save from the previous build loaded unchanged.
- Kit unchanged (`git status docs/design-system` clean).

Separate review: diff reviewed; no product behavior changed beyond the two text changes recorded in FEATURES.md (CAN-17, EMP-11). FEATURES.md diff is mostly Prettier re-padding the table.

## Follow-up: Node 26

Instructor decision (2026-12-20): use the installed Node 26 instead of installing Node 24. `.nvmrc` → 26 (CI reads it), `engines` → `>=26 <27`, netlify.toml `NODE_VERSION = "26"`, setup docs updated. The immutable kit's `scripts/check.mjs` hard-codes Node 24, so `design-system:check` now runs host-side [check-kit.mjs](../design-system/check-kit.mjs) with the same reference/syntax/test checks; the kit itself is unchanged and still hash-verified.

`./scripts/verify` on Node 26.15.1: format, kit hashes (67 files), kit checks (333 local references, 6/6 tests), lint, typecheck, unit tests 36/36, packet and build pass; test:e2e fails only because Playwright Chromium is not installed locally (34 not started). CI provisions Chromium itself.
