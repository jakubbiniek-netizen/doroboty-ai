# Candidate comparison table ("Porównanie kandydatów", formerly "Porównanie projektów" / "Tabela projektów")

## Intent and acceptance

Let an employer compare all applications to one job by the job's three approved experience areas instead of by cards with similar summaries.

- "Moje oferty": the application count links to `/#/app/kandydaci?oferta=:id`.
- "Kandydaci": the job filter shows which job is selected and links back to all candidates. An unknown job shows recovery. Jobs with experience areas get a Karty / Tabela projektów switch. Cards are unchanged.
- Table: rows are candidates, columns are areas. Each cell shows a role → effect excerpt, a specificity tag (concrete / partial / general / none) and an optional gap. The NDA icon appears for candidates in NDA mode. Each application has one prepared interview question, and the candidate name is a keyboard link to the existing detail. A note under the table states that the content is a simulation.
- Selection, then "Zaproś na rozmowę (N)", then ConfirmDialog with "Dlaczego te osoby?". The existing stage rules move the selected applications to interview_invited, the reason becomes the history note, and a status confirmation follows.
- Data: the BrightLabs job "Wyszukiwarka dokumentów" and five candidates are taken verbatim from the case data file (`case-forge-dane-tabela-projektow.json`). All five applications are reviewed, and only Bartek C. is in NDA mode. Marek's application is unchanged.

## Families and host decisions

There is no kit table. The table reuses the `prototype-panel` surface, existing tokens, Base UI Checkbox/Button, ConfirmDialog (extended with optional `children`, `actionVariant` and `finalFocus`; the Settings caller is unchanged) and the C05 pressed-button pattern for the view switch. SpecificityTag is a descriptive label, separate from MatchScore. `agent-kit/` is unchanged.

Stage rules allow interview_invited only from reviewed. The seed therefore records submitted, then reviewed, and checkboxes are disabled for other stages. A new `stage_many` action validates every target before changing any of them.

Fields not present in the case file and required by the schema: the job summary, description, taxonomy and location (built from the three areas; salary 18 000–25 000 PLN net + VAT per month on B2B was supplied later by the user); the candidates' headline and location ("Polska"), with the CV text equal to the provided summary. The application answer is composed from the project card.

Persistence: new fields are optional, so existing v1 saves still load. Saved state contains the whole scenario, so existing browsers see the new job and applications only after the Settings reset. The storage key is intentionally not bumped.

## Follow-up: stage segments, per-person reasons, detail link

- With a job selected, both views get stage segments Do decyzji / W procesie / Zakończone / Wszyscy with counts, defaulting to Do decyzji. The state is in `&etap=`. Withdrawn is listed only under Wszyscy, because the requested groups do not name it.
- The invite dialog has one required "Dlaczego [imię]?" field per person. `stage_many` now takes `items: { applicationId, note }[]`, rejects any blank note and remains all-or-nothing.
- Under the name is a "Zobacz zgłoszenie →" link (Button `link` variant). The row has a hover highlight but is not a click target.

## Follow-up: labels and job select

- The views are named "Lista zgłoszeń" and "Porównanie projektów". A line under the switch describes the active view. The table caption is "Porównanie projektów: [oferta]".
- "Kandydaci" has an "Oferta" select (kit `FormSelect`) with "Wszystkie oferty" plus the company's jobs, stored in `oferta`. The default is all jobs and the list. The pink selected-job notice is gone, so the job is named only once.
- The view switch is always visible. The comparison is disabled with a visible hint for all jobs or a job without experience areas. Stage segments now work for all jobs too, still defaulting to "Do decyzji".
- `stageGroupCounts` and `comparisonUnavailableReason` live in the model and have unit tests.

## Follow-up: always-enabled comparison, Moje oferty link, MatchScore

- The views are now "Lista zgłoszeń | Porównanie kandydatów". The comparison description reads "Co każdy kandydat zrobił sam w obszarach z ogłoszenia." and the caption "Porównanie kandydatów: [oferta]". This supersedes the earlier labels and the disabled button above.
- "Porównanie kandydatów" is always enabled and has no tooltip. Without a comparable job, a click keeps the view, shows a visible hint and moves focus to "Oferta". Changing the job clears the hint.
- The menu opens all jobs with the list. "N aplikacji" on Moje oferty opens the comparison directly for a job with experience areas, via `candidatesHref`. Such jobs also get a "Porównaj kandydatów →" link.
- Under each name in the table is the existing MatchScore. The component has a single 13px size, so that is the smallest variant. No new score badge was added.
- Stage segments, selection, invitations with per-person reasons and "Zobacz zgłoszenie →" are unchanged.

## Follow-up: areas for every job, small comparisons, project card in detail

- "AI Product Manager" and "AI Operations Specialist" got three experience areas derived from their descriptions, and each description now ends with "### Trzy obszary doświadczenia" plus the same closing sentence as "Wyszukiwarka dokumentów":
  - AI Product Manager: `discovery`, `pilot`, `rekomendacja`.
  - AI Operations Specialist: `proces`, `automatyzacja`, `wdrozenie`.
- The comparison now lists every application in the segment (`comparisonRows`), so it works with 1 candidate or 0 ("Brak zgłoszeń do tej oferty."). Marek Nowak has no project card: his row has the name, stage, MatchScore and link, plus one full-width "Brak karty projektów – zgłoszenie wysłane przed jej wprowadzeniem." No data was invented for him. His checkbox follows `nextStages` (submitted, so none until reviewed).
- The employer detail shows "Karta projektów" in the "Odpowiedź" tab instead of the raw text when a card exists. The candidate's view keeps the raw text, because tags, gaps and the interview question are employer-side.
- Existing browser saves keep the old jobs (without areas) until "Resetuj scenariusz" in Settings.

## Validation

See the final report of this task for the checks that actually ran.
