# DoRoboty.ai — AIPH3 prototype

A frontend-only job marketplace for participants to extend and test. Built with React, TypeScript and Vite, using Base UI components. The required visual direction for new and changed screens is the accepted Poster People design system.

## Design system — start here for UI work

Read [project integration instructions](docs/design-system/README.md), [host implementation rules](docs/design-system/IMPLEMENTATION.md) and [application acceptance checklist](docs/design-system/VERIFICATION.md), then [design.md](docs/design-system/agent-kit/design.md), [component API](docs/design-system/agent-kit/components/API.md) and the relevant [human documentation](docs/design-system/agent-kit/reference/index.html). The complete 67-file kit is stored under docs/design-system/agent-kit, including reusable CSS/JS, component states, listing/offer examples, screenshots, Geist Serif with license and illustration. No other chat or global skill is required.

```sh
npm run design-system:check
npm run design-system:dev
```

With Node 26, the first command verifies the preserved kit and examples; the second serves a separate local preview at http://127.0.0.1:8952/. No kit installation is needed. The main app uses port 3001 as below.

Build UI from this system, adapting its anatomy and visual roles into the existing React/Base UI components and host tokens. Preserve application behavior and hash routing; do not replace product state with the standalone demo fixtures/controllers. The application has a host adaptation. For every UI task, compare the affected anatomy, type roles, state and keyboard behavior with the reference; passing kit checks alone does not establish visual acceptance. See the integration guide for exact reading order, assets, React mapping, responsive rules and verification. AGENTS.md and CLAUDE.md enforce the same direction.

## Run

Requirements: **Node.js 26 and npm**.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3001. No environment file, account, database or additional service is required. Package installation requires access to the npm registry.

Select Anna or Marek as a candidate, Karolina or Tomasz as an employer, or the instructor. Publish a job, apply, switch person and record the employer decision. Changes survive reload in this browser; settings provide export, import and reset. AI and scores simulate prepared scenarios. Use example CVs only.

## Build and verify

```sh
npm run build
npm run preview
./scripts/verify
```

The static output is dist/. Browser checks require an already provisioned Playwright Chromium; starting the app never installs it. See [participant guide](docs/PARTICIPANT_GUIDE.md), [architecture](docs/architecture.md), [current features](FEATURES.md) and [case protocol](docs/case/CASE_PROTOCOL.md).

To distribute a baseline participant package, run npm run package:participant -- /absolute/output/directory. This excludes Git history and instructor source material. Never distribute this repository’s history as a stage-safe packet.

## Release on Netlify

The participant prototype is hosted on Netlify (Free plan, credit-based with a hard limit: when monthly credits run out the site is paused until the next billing cycle). [netlify.toml](netlify.toml) builds with `npm run build`, publishes `dist/` and pins Node 26. No secrets are needed. PostHog analytics is optional: set `VITE_PUBLIC_POSTHOG_TOKEN` (project token) and `VITE_PUBLIC_POSTHOG_HOST` (for example `https://eu.i.posthog.com`) in Netlify for the Production context only, then redeploy, because Vite reads them at build time. The project token is visible in the published JavaScript by design; never use a personal API key here. If either variable is missing, PostHog does not start.

1. Merge to `main` only after the GitHub CI run for that commit is green. `main` is the Netlify production branch; do not publish other branches to production.
2. Netlify builds and publishes the commit. Each production deploy costs credits; pull request Deploy Previews and rollbacks do not. Batch changes rather than deploying every small fix.
3. In the Netlify deploy list, confirm the published deploy shows the expected commit, then run the smoke check below.
4. Check credit usage in the Netlify team billing page once a week during the course.

### Smoke check after each production deploy

Use the production URL in a private browser window (no existing local data):

1. The home page loads, with the illustration and fonts.
2. A deep link such as `/#/oferty/ai-product-manager` opens the offer directly.
3. Choose Anna Kowalska, apply to that offer with a short synthetic answer and the approval checkbox; "Aplikacja wysłana" appears and survives a reload.
4. Choose Karolina Wiśniewska; the offer's "Porównaj kandydatów" shows Anna's application.
5. Settings → "Eksportuj dane" downloads a JSON file.

**Roll back** (Netlify → Deploys → previous deploy → "Publish deploy") if any step fails, the page is blank, or participants report that the site does not load. Older builds read this version's saves because new stored fields are optional; a save from a newer schema version is protected from overwrite and can be exported from Settings.

### When the site is down during the course

1. Check whether the problem is Netlify itself (Netlify status page) or exhausted credits (team billing page shows the site as paused).
2. If the latest deploy broke the site, publish the previous deploy (step above) and post on the course channel.
3. If credits are exhausted or Netlify is unavailable, tell participants on the course channel to run the prototype locally: `npm ci`, then `npm run dev`, then open http://127.0.0.1:3001. Their browser data from the hosted version stays tied to that address; they can export it once the site is back.
4. After recovery, run the smoke check and note what happened in docs/learnings/.

Participants report problems on the course channel with a screenshot, the page address and, if useful, an exported scenario file (synthetic data only). There is no automatic error collection by design. The only external requests are optional PostHog pageviews and clicks (FEATURES.md, SYS-03).
