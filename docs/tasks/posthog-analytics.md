# PostHog analytics

## Intent and acceptance

See pageviews and the home page "Zobacz oferty" click (Autocapture) in PostHog on production.

- posthog-js from npm; token and host only from `VITE_PUBLIC_POSTHOG_TOKEN` / `VITE_PUBLIC_POSTHOG_HOST`. Without both, PostHog does not start and the app is unchanged.
- Autocapture and pageviews on; session recording off in code.
- Private places carry `ph-no-capture`, including portalled dialogs; private data does not reach event addresses or titles.
- No visual or behavior change to the app, except the privacy page text, which now describes PostHog (approved separately).

## Decisions

- Routes are private unless listed in `publicRoutes` ([privacy.ts](../../src/features/analytics/privacy.ts)). The Shell puts `ph-no-capture` on the page container, so a new screen is skipped until someone lists it as public.
- Dialogs and select lists render outside that container, so ConfirmDialog and FormSelect carry the class themselves.
- HashRouter keeps the route in the URL hash. PostHog's `history_change` ignores the hash and its hash option would count every filter change, so the Shell sends `$pageview` when the route path changes. A redirect counts once.
- `before_send` removes query strings and record IDs from every address, including link targets in clicked elements. Offer and company slugs are kept, so other text typed after `/oferty/` or `/firmy/` is sent. It also drops all events except `$pageview` and `$autocapture`.
- Remote config is off, so PostHog project settings cannot enable other collection. Their Autocapture switch has no effect either; change it in code.
- All events have `$pathname` `/`; the screen is in `$current_url`.
- `persistence: "memory"`: PostHog keeps nothing in the browser (owner decision, 2026-12-21). Each page load counts as a new person and session, so unique and returning visitor numbers are not meaningful; pageviews and clicks are.

## Validation

Windows 11, Node 26.15.1, 2026-12-21:

- format:check, lint, typecheck, unit tests (55/55) and build pass. Vite warns about a JavaScript chunk above 500 kB (1,023 kB; 337 kB gzip).
- Test build with a fake token and a local stand-in for PostHog, in the desktop app browser: "Zobacz oferty" arrived as `$autocapture` with its text, and each screen change as `$pageview`. Search, application, CV tabs, profile, comparison, invitation dialog with a reason, recruiting note, stage change and reset dialog were exercised with marker texts. No marker, person name, record ID or query string appeared in the received events. Only the event endpoint was requested.
- Build without a token: home and offers work, no external requests, no PostHog localStorage entries, no console messages.
- Not checked: a real PostHog project, Netlify, CI, Playwright journeys (Chromium is not installed here), mobile layout, a separate review pass.

## Review follow-up

An independent review of PR #1 found no leak of candidate data. Fixed after it: the settings export click was collected through a temporary link outside the skipped container; the privacy page wrongly said that no form text is collected (published offer titles and company names can appear in clicks); redirects sent two pageviews; the home page had two addresses; browsers without `URL.canParse` sent nothing; `/app/oferty` and the link to the candidate's own application are now skipped.

Added [browser tests](../../tests/e2e/analytics.spec.ts) that use a separate build with a fake token and intercept all PostHog requests. All three pass locally in Edge; the Edge processes hung on shutdown after the tests, so the full suite was left to CI (Chromium).

## Production check and in-memory identity

2026-12-21, after PR #1 was merged: the owner confirmed Pageview and "Zobacz oferty" (Autocapture) from production in the real PostHog project (EU). Its events contained an approximate location derived from the IP address and no IP property.

Follow-up on `feat/posthog-bez-zapisu`: PostHog identity is in memory only, and the privacy page mentions the approximate location instead of the identifier and cookie.

- Test build with a fake token and a local stand-in for PostHog, in the desktop app browser: `$pageview` and the "Zobacz oferty" `$autocapture` arrived; cookies, localStorage and sessionStorage had no PostHog entries. Two short-lived localStorage probes (`__mplssupport__` and `test`, no identifier) were written at start and were gone afterwards.
- Entries saved by the first production version are not removed or used by this one. They stay in browsers that visited it until site data is cleared.
- format:check, lint, typecheck, unit tests (58/58) and build pass.
- The home click browser test now also asserts that no PostHog cookie or storage entry exists. It has not run yet: Edge and Chrome did not start under Playwright on this machine, so it is left to CI on the pull request.
- Not checked: this version on production.

Open for the owner: whether this setup still needs consent or other legal wording.
