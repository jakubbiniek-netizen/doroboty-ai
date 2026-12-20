import { useId } from "react";
import { LockKeyhole } from "lucide-react";
import type { ProjectCardEntry } from "./model";
import { SpecificityTag } from "./specificity-tag";

/**
 * Full project card in the employer's application detail ("Odpowiedź" tab). It reuses the comparison
 * table's SpecificityTag, gap, NDA and question styles; employer-only, because tags, gaps and the
 * interview question are the recruiter's prepared reading, not something the candidate wrote.
 */
export function ProjectCard({
  areas,
  entries,
  interviewQuestion,
}: {
  areas: { id: string; label: string }[];
  entries: ProjectCardEntry[];
  interviewQuestion?: string;
}) {
  const headingId = useId();
  // Follow the job's areas; an older save without areas falls back to the card's own order.
  const sections = areas.length
    ? areas.map((area) => ({
        key: area.id,
        label: area.label,
        entry: entries.find((x) => x.areaId === area.id),
      }))
    : entries.map((entry) => ({ key: entry.areaId, label: entry.areaId, entry }));
  return (
    <section className="project-card" aria-labelledby={headingId}>
      <h3 id={headingId}>Karta projektów</h3>
      {sections.map(({ key, label, entry }) => (
        <section className="project-card-area" key={key}>
          <h4>{label}</h4>
          {entry ? (
            <>
              <p className="project-card-tags">
                <SpecificityTag value={entry.specificity} />
                {entry.nda && (
                  <span className="project-table-nda project-card-nda">
                    <LockKeyhole aria-hidden="true" className="size-4" />
                    Tryb NDA
                  </span>
                )}
              </p>
              <dl className="project-card-fields">
                <dt>Projekt</dt>
                <dd>{entry.project}</dd>
                <dt>Twoja rola</dt>
                <dd>{entry.role}</dd>
                <dt>Efekt</dt>
                <dd>{entry.effect}</dd>
                {entry.learned && (
                  <>
                    <dt>Czego się nauczyłeś</dt>
                    <dd>{entry.learned}</dd>
                  </>
                )}
              </dl>
              {entry.gap && (
                <p className="project-table-gap">
                  <span className="sr-only">Brak w opisie: </span>
                  {entry.gap}
                </p>
              )}
            </>
          ) : (
            <p className="project-table-no-card">Brak wpisu dla tego obszaru.</p>
          )}
        </section>
      ))}
      {interviewQuestion && (
        <p className="project-table-question">
          <span className="project-table-question-label">Pytanie na rozmowę</span>
          {interviewQuestion}
        </p>
      )}
    </section>
  );
}
