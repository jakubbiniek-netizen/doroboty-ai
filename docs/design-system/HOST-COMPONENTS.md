# Poster People — React host component catalog

This is the receiving application's component map, checked against the implemented code on November 2, 2026. Use it with the immutable [source API](agent-kit/components/API.md), [integration rules](IMPLEMENTATION.md), [record APIs](RECORDS.md) and [acceptance checklist](VERIFICATION.md). These host components implement user-requested extensions; they do not create a new v1 kit release. [STATUS.md](STATUS.md) separates implementation evidence from unresolved audit findings.

## Choose an existing owner

| Need                                  | Reuse                                                                            | Contract / documentation                                                                                                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base interaction control              | [Button and other primitives](../../src/components/ui/)                          | Base UI behavior and `render` composition; keep one shared control family.                                                                                                          |
| Role listing/card                     | [JobCard](../../src/features/jobs/job-card.tsx)                                  | Actual job/company, shared conditions, noninteractive facts; supply candidate-specific `saved` state to expose the existing save action. Company-page omission is still open NH-04. |
| Amount and agreement basis            | [SalaryFact](../../src/features/jobs/salary-fact.tsx)                            | `job: Job`; amount/currency and supporting contract/kind/period, or explicit absence.                                                                                               |
| Contextual return                     | [BackLink](../../src/components/back-link.tsx)                                   | `to: LinkProps["to"]`, `children: ReactNode`; destination-specific label, shared arrow and feedback. See below.                                                                     |
| Candidate/employer application detail | [ApplicationRecord](../../src/features/prototype/application-record.tsx)         | Shared snapshot/header/history composition; controllers authorize and project history, [contract](RECORDS.md#shared-application-composition).                                       |
| Submitted materials with tabs         | [RecordSheet](../../src/components/record-sheet.tsx)                             | `label`, nonempty `sections`, optional `attachment`/`children`/`footer`; [full API](RECORDS.md#recordsheet).                                                                        |
| Saved local CV                        | [CvAttachment](../../src/features/prototype/cv-attachment.tsx)                   | Snapshot-safe stack/row, context label and optional native PDF preview; [full API](RECORDS.md#cvattachment).                                                                        |
| Recorded event history                | [ProcessTimeline](../../src/components/process-timeline.tsx)                     | Ordered actual events, dates and optional role-filtered notes; [full API](RECORDS.md#processtimeline).                                                                              |
| Scenario percentage                   | [MatchScore](../../src/features/prototype/match-score.tsx)                       | `score: number` validated by the domain; noninteractive shared color scale, [thresholds](RECORDS.md#matchscore).                                                                    |
| Job context during application        | [ApplicationOfferPreview](../../src/features/jobs/application-offer-preview.tsx) | `job: JobWithCompany`; real company/title/facts/pay/summary plus in-place full description.                                                                                         |
| Mobile filter surface                 | [ResponsivePanel](../../src/components/responsive-panel.tsx)                     | `title`, `description`, `children`, `resultCount`; inline above 850px, named Base UI dialog at <=850px. Search remains outside.                                                     |
| Successful submission decoration      | [ConfettiBurst](../../src/components/confetti-burst.tsx)                         | `origin: { x: number; y: number } \| null` in viewport CSS pixels; one decorative burst per mount. See below.                                                                       |

| Compare applications to one job | [ProjectTable](../../src/features/prototype/project-table.tsx) | `job` with `experienceAreas`, the segment's `applications` (with or without `projectCard`), `totalCount`, `groupLabel`; see [ProjectTable](#projecttable). |
| Read one project card | [ProjectCard](../../src/features/prototype/project-card.tsx) | `areas`, `entries`, optional `interviewQuestion`; employer detail only, see [ProjectTable](#projecttable). |
| Describe project specificity | [SpecificityTag](../../src/features/prototype/specificity-tag.tsx) | `value: "concrete" \| "partial" \| "general" \| "none"`; descriptive text label, not a score. |
| Confirmation with optional fields | [ConfirmDialog](../../src/components/confirm-dialog.tsx) | `title`, `description`, `onConfirm`, `pending`, optional `error`, `label`, `actionVariant` (`destructive` default), `children`, `finalFocus`. |

Do not create another job card, score badge, return link or file-row family for a new route. Reuse the composition and document genuinely missing semantics before adding a variant.

## BackLink

```tsx
<BackLink to={`/oferty/${job.slug}`}>Wróć do oferty</BackLink>
<BackLink to="/oferty">Wróć do ofert</BackLink>
```

C13 host treatment: Arial/system sans 13px, 12px at <=700px; ink; 17px decorative arrow; 9px gap; 36px minimum height. The shared `.back-link` recipe lives in [poster-people.css](../../src/app/poster-people.css). Hover uses the shared background/pointer plus a 4px-offset underline; keyboard focus uses the existing anchor focus recipe. Native React Router links preserve copied URLs and Enter activation. Page CSS owns surrounding layout, not independent arrow/link styling. C17 recovery CTAs remain separate controls.

## Score facts and ordinary facts

MatchScore uses the source fact-pill anatomy with dedicated **host** colors: 0–39 red, 40–59 orange, 60–79 yellow, 80–100 vivid green. The exact tokens and contrast evidence are in [RECORDS.md](RECORDS.md#matchscore) and the score task (`docs/tasks/match-score-colors.md`). Salary facts remain light pink. Score colors do not redefine error/success controls or assess arbitrary CVs. Always keep the numerical percentage readable.

## Pointer, hover and focus

[interactions.css](../../src/app/interactions.css) owns feedback for enabled anchors, native buttons, button-role controls and submit/button/reset inputs, including portal consumers. Every enabled action gets a pointer and a visible background/text color change. Disabled/native/Base UI unavailable states are excluded and use an unavailable cursor.

Button variants set `--control-hover-bg`; `--control-hover-text` can preserve selected-state contrast. Primary pink becomes #ffacef; quiet controls/plain links use supporting pink; selected ink navigation remains ink/white and lightens on hover. Preserve existing outlines, geometry and state semantics. A disclosure `summary` has its own equivalent pointer/hover/focus recipe in the application composition. Noninteractive scores, salary and labels receive no action hover.

## Application offer preview and form

Owners: [ApplyPage](../../src/features/prototype/workspace.tsx), [ApplicationOfferPreview](../../src/features/jobs/application-offer-preview.tsx), [application.css](../../src/app/application.css). The preview composes CompanyLogo, SalaryFact and JobDescription from the actual published job, without fetching external content. A native disclosure reveals the complete description without navigating, changing consent or resetting the answer.

Wide screens place offer context beside one outlined form sheet. At <=850px context precedes the form. Expanded description disables sticky positioning. The form contains the existing CV row, editable answer, trimmed character count, explicit consent and shared actions; CV is not another nested card. Its context label is “CV z Twojego profilu”. Employer submitted materials instead use the snapshot label and CV-only tab/preview. Preserve explicit draft saving, hidden legacy fields, consent reset after answer edits, validation focus, role gates and immutable submission data.

Offer detail keeps a 10px gap between adjacent Apply/Save React links/buttons. The source `.button + .button` rule cannot apply when the receiving markup has different classes.

## ConfettiBurst

The portal renders 30 deterministic particles in the existing pink/yellow/ink palette for 850ms. Supply the successful button's `getBoundingClientRect()` center in viewport coordinates. `null` renders nothing. The viewport-clipped, aria-hidden overlay never intercepts input or creates scrollbars; the owner removes it on unmount. Reset to null before starting a later, independently authorized burst; simply moving an existing non-null origin is not a replay API.

The application owns success semantics: run the existing submit operation first, guard against repeats, show “Wysłano!” and disable editing/actions briefly, then redirect after 900ms. One live status region carries draft/success messages; animation is never the only confirmation. Errors, draft saves and existing-record visits do not celebrate. The owner skips decoration and delay with reduced motion; CSS also hides an active burst if that preference changes. Clear the redirect timer when leaving the page. Do not attach this behavior to generic Button clicks, infer persistence success beyond the local operation, or add a remote asset/dependency.

## ProjectTable

Host extension: the v1 kit has no table. Route: `/#/app/kandydaci?oferta=:id&widok=tabela`, reached through the Lista zgłoszeń / Porównanie kandydatów switch (buttons with `aria-pressed`, C05 behavior; the URL owns the view) or the Moje oferty links. The table caption reads "Porównanie kandydatów: [oferta]". The surface reuses the `prototype-panel` recipe: card background, `--gui-radius-m` and `--gui-edge-shadow`, with an ink rule under the header row and neutral row separators.

- Job select: an "Oferta" field (kit `FormSelect` inside the shared `Field` label) with "Wszystkie oferty" plus the company's jobs, stored in the existing `oferta` parameter. It replaces the earlier pink selected-job notice, so the job is named only once. The menu entry opens Wszystkie oferty with Lista zgłoszeń. On Moje oferty, "N aplikacji" sets the job and, for a job with `experienceAreas`, opens the comparison directly (`candidatesHref`); such jobs also get a "Porównaj kandydatów →" text link. An unknown id shows recovery.
- View switch: always visible. A muted line under it describes the active view ("Podsumowanie zgłoszenia i Match Score." / "Co każdy kandydat zrobił sam w obszarach z ogłoszenia."). "Porównanie kandydatów" is never disabled and has no tooltip. Without a comparable job, a click keeps the current view, shows a visible ink `role="status"` hint under the switch (linked by `aria-describedby`): "Wybierz ofertę, aby porównać kandydatów." or "Ta oferta nie ma obszarów doświadczenia.", and moves focus to the "Oferta" field. Changing the job clears the hint; choosing a job without areas also drops `widok`.
- Stage segments (list and comparison, for all jobs or one job): "Do decyzji (n) · W procesie (n) · Zakończone (n) · Wszyscy (n)" as a second `aria-pressed` button group (C05 behavior), with the state in `&etap=` (`w-procesie`, `zakonczone`, `wszyscy`; no parameter means the default `Do decyzji`). Groups come from `stageGroupStages` in the model: decision = submitted + reviewed, process = interview_invited + first_conversation_held + continued, closed = hired + rejected. Withdrawn appears only under "Wszyscy". Counts ignore the card search query. An empty segment keeps the table header and shows "Brak zgłoszeń w „…”".
- Anatomy: semantic `<table>` with a serif `<caption>`, `scope="col"` area headers and a `scope="row"` candidate cell. The candidate cell contains the candidate name as a native React Router link to the existing detail, an NDA lock icon with screen-reader text, a secondary MatchScore (the existing component at its only, 13px size; no separate score badge), the stage as the shared `.record-stage` pill (the same element as in the application detail header, no table-specific style), a "Zobacz zgłoszenie →" link styled with the Button `link` variant at `xs` size (accessible name "Zobacz zgłoszenie: [name]"; decorative arrow hidden), and the one prepared interview question.
- Row hover: `--gui-neutral-3` background as a reading aid. The row is not a click target, because it contains links and possibly a checkbox. The selected row's pink background takes precedence.
- Area cell: SpecificityTag, then a role → effect excerpt (about 90 characters per part; the arrow is hidden from assistive technology and replaced by the text "Efekt:"), an optional dashed `gap` note labelled for screen readers as "Brak w opisie", and the project, or "Projekt objęty NDA".
- Selection: a Base UI Checkbox is rendered only in rows where `nextStages` allows `interview_invited`. Other rows keep an empty selection cell of the same width; there are no disabled checkboxes. "Zaproś na rozmowę (N)" opens ConfirmDialog with one required "Dlaczego [imię]?" field per selected person, in a list that scrolls at 50vh. Missing reasons are marked `aria-invalid`, named in the dialog error and focused. Success runs one atomic `stage_many` transition with a note per application, clears the selection and moves focus (`finalFocus`) to a `role="status"` message that ends with "Znajdziesz ich w »W procesie«" ("to zgłoszenie" for one person). The message stays visible after the invited rows leave the current segment. Cancel and Escape return focus to the trigger.
- Responsive: the table keeps a 960px minimum inside a focusable, named horizontal scroll region. At <=850px the candidate column stays sticky and actions align to the start. The page itself never scrolls horizontally (checked at 375px).
- Rows: every application in the active segment, via `comparisonRows`. An application without `projectCard` keeps the checkbox rule, name, MatchScore, stage pill and link, and replaces the area cells with one `colSpan` cell in muted italic: "Brak karty projektów – zgłoszenie wysłane przed jej wprowadzeniem." No data is invented. With no applications to the job at all, the empty row reads "Brak zgłoszeń do tej oferty."; an empty segment keeps "Brak zgłoszeń w „…”".
- A fixed note under the table says that tags and questions are prepared scenario data, not AI model output.
- ProjectCard (application detail, "Odpowiedź" tab, employer only): replaces the raw "Przesłana aplikacja" text when the application has a card. The heading "Karta projektów" (h3) is followed by one section per job area (h4 label, separated by a `--gui-neutral-3` rule), SpecificityTag with an optional "Tryb NDA" lock marker, a `dl` of Projekt / Twoja rola / Efekt / Czego się nauczyłeś (when present; one column under 600px), the dashed `gap` note, and finally "Pytanie na rozmowę". It reuses the table's tag, gap, NDA and question classes. The candidate's own view keeps the raw text, because tags, gaps and the question are the recruiter's prepared reading.

SpecificityTag uses a white fill, a 1px ink border, `--gui-radius-xs`, 600 weight and a dot mark (●●● / ●●○ / ●○○). It has no colour scale, no percentage and no pill shape, so it cannot be read as MatchScore. `none` ("Nie robił(a)") is an honest declaration: a neutral grey border and regular weight, never error colours, and visually distinct from `general`.

## Style ownership

| Owner                                                | Scope                                                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| [tokens.css](../../tokens.css)                       | Source-role aliases plus explicitly documented host score/status colors.      |
| [poster-people.css](../../src/app/poster-people.css) | Shared host typography, facts, BackLink and decorative confetti.              |
| [records.css](../../src/app/records.css)             | Record-sheet/timeline/file-row recipes and recruiting geometry.               |
| [application.css](../../src/app/application.css)     | Candidate application layout, disclosure, form spacing and successful button. |
| [project-table.css](../../src/app/project-table.css) | Job select, view switch, ProjectTable, ProjectCard and SpecificityTag.        |
| [interactions.css](../../src/app/interactions.css)   | Shared enabled/disabled cursor and hover contract.                            |
| [marketplace.css](../../src/app/marketplace.css)     | React/Base UI source adaptations and offer action separation.                 |

Keep common recipe styling separate from route geometry. Existing code remains subject to review; a component's presence in this catalog does not verify every caller or resolve the open company-page audit.
