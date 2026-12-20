import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { LockKeyhole } from "lucide-react";
import { MatchScore } from "./match-score";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { comparisonRows, nextStages, stageLabels, type Application, type State } from "./model";
import { usePrototype } from "./store";
import { SpecificityTag } from "./specificity-tag";

type Job = State["jobs"][number];
const INVITE_STAGE = "interview_invited";
const SUMMARY_LENGTH = 90;

function shorten(value: string) {
  const text = value.trim();
  if (text.length <= SUMMARY_LENGTH) return text;
  const cut = text.slice(0, SUMMARY_LENGTH);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : SUMMARY_LENGTH).replace(/[\s.,;:–-]+$/, "")}…`;
}
function peopleCount(count: number) {
  if (count === 1) return "1 osobę";
  const units = count % 10;
  const tens = count % 100;
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? `${count} osoby` : `${count} osób`;
}
const firstName = (name: string) => name.split(" ")[0];

export function ProjectTable({
  job,
  applications,
  totalCount,
  groupLabel,
}: {
  job: Job;
  /** Applications of the active stage segment. */
  applications: Application[];
  /** All applications to the job, in every stage; 0 shows "Brak zgłoszeń do tej oferty." */
  totalCount: number;
  /** Name of the active stage segment, used in the empty state. */
  groupLabel: string;
}) {
  const { run } = usePrototype();
  const areas = job.experienceAreas ?? [];
  const captionId = useId();
  const fieldId = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  const finalFocus = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const fields = useRef<Record<string, HTMLTextAreaElement | null>>({});
  // Every application is a row; ones sent before project cards existed have no cells.
  const table = comparisonRows(areas, applications);
  const canInvite = (a: Application) => nextStages[a.stage].includes(INVITE_STAGE);
  const chosen = applications.filter((a) => selected.includes(a.id) && canInvite(a));

  function invite() {
    const empty = chosen.filter((a) => !reasons[a.id]?.trim()).map((a) => a.id);
    if (empty.length) {
      setMissing(empty);
      setError(
        `Uzupełnij powód: ${chosen
          .filter((a) => empty.includes(a.id))
          .map((a) => firstName(a.candidateName))
          .join(", ")}.`,
      );
      fields.current[empty[0]]?.focus();
      return;
    }
    const ok = run({
      type: "stage_many",
      stage: INVITE_STAGE,
      items: chosen.map((a) => ({ applicationId: a.id, note: reasons[a.id].trim() })),
    });
    if (!ok) {
      setError("Nie udało się zapisać zaproszenia. Sprawdź etapy wybranych zgłoszeń.");
      return;
    }
    setConfirmation(
      `Zaproszono na rozmowę ${peopleCount(chosen.length)}: ${chosen
        .map((a) => a.candidateName)
        .join(", ")}. Powody zapisano w historii zgłoszeń. ${
        chosen.length === 1
          ? "Znajdziesz to zgłoszenie w »W procesie«."
          : "Znajdziesz ich w »W procesie«."
      }`,
    );
    setSelected([]);
    setReasons({});
    setMissing([]);
    setError("");
    finalFocus.current = statusRef.current;
    setOpen(false);
  }

  return (
    <section className="project-table-section" aria-labelledby={captionId}>
      <p ref={statusRef} role="status" tabIndex={-1} className="project-table-status">
        {confirmation}
      </p>
      <div className="project-table-actions">
        <Button
          ref={triggerRef}
          disabled={chosen.length === 0}
          onClick={() => {
            finalFocus.current = triggerRef.current;
            setError("");
            setMissing([]);
            setOpen(true);
          }}
        >
          Zaproś na rozmowę ({chosen.length})
        </Button>
      </div>
      <div className="project-table-scroll" role="region" aria-labelledby={captionId} tabIndex={0}>
        <table className="project-table">
          <caption id={captionId}>Porównanie kandydatów: {job.title}</caption>
          <thead>
            <tr>
              <th scope="col" className="project-table-select">
                <span className="sr-only">Wybór</span>
              </th>
              <th scope="col">Kandydat</th>
              {areas.map((area) => (
                <th scope="col" key={area.id}>
                  {area.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.length === 0 && (
              <tr>
                <td colSpan={areas.length + 2} className="project-table-empty">
                  {totalCount === 0
                    ? "Brak zgłoszeń do tej oferty."
                    : `Brak zgłoszeń w „${groupLabel}”.`}
                </td>
              </tr>
            )}
            {table.map(({ application: a, cells }) => {
              const nda = a.projectCard?.some((entry) => entry.nda) ?? false;
              const eligible = canInvite(a);
              return (
                <tr key={a.id} data-selected={selected.includes(a.id) || undefined}>
                  <td className="project-table-select">
                    {/* Only invitable applications get a checkbox; others keep an empty cell. */}
                    {eligible && (
                      <Checkbox
                        checked={selected.includes(a.id)}
                        aria-label={`Zaznacz: ${a.candidateName}`}
                        onCheckedChange={(checked) =>
                          setSelected((current) =>
                            checked ? [...current, a.id] : current.filter((x) => x !== a.id),
                          )
                        }
                      />
                    )}
                  </td>
                  <th scope="row" className="project-table-person">
                    <span className="project-table-name">
                      <Link to={`/app/kandydaci/${a.id}`}>{a.candidateName}</Link>
                      {nda && (
                        <span className="project-table-nda" title="Tryb NDA">
                          <LockKeyhole aria-hidden="true" className="size-4" />
                          <span className="sr-only">Tryb NDA</span>
                        </span>
                      )}
                    </span>
                    <span className="project-table-score">
                      <MatchScore score={a.score} />
                    </span>
                    <span className="project-table-stage">
                      <span className="record-stage">{stageLabels[a.stage]}</span>
                    </span>
                    <Link
                      to={`/app/kandydaci/${a.id}`}
                      className={`${buttonVariants({ variant: "link", size: "xs" })} project-table-open`}
                      aria-label={`Zobacz zgłoszenie: ${a.candidateName}`}
                    >
                      Zobacz zgłoszenie <span aria-hidden="true">→</span>
                    </Link>
                    {a.interviewQuestion && (
                      <span className="project-table-question">
                        <span className="project-table-question-label">Pytanie na rozmowę</span>
                        {a.interviewQuestion}
                      </span>
                    )}
                  </th>
                  {!cells && (
                    <td colSpan={areas.length} className="project-table-no-card">
                      Brak karty projektów – zgłoszenie wysłane przed jej wprowadzeniem.
                    </td>
                  )}
                  {cells?.map((entry, index) => {
                    const area = areas[index];
                    if (!entry) return <td key={area.id}>–</td>;
                    return (
                      <td key={area.id}>
                        <SpecificityTag value={entry.specificity} />
                        <p className="project-table-summary">
                          {entry.specificity === "none" ? (
                            shorten(entry.role)
                          ) : (
                            <>
                              {shorten(entry.role)}
                              <span className="project-table-arrow" aria-hidden="true">
                                {" → "}
                              </span>
                              <span className="sr-only"> Efekt: </span>
                              {shorten(entry.effect)}
                            </>
                          )}
                        </p>
                        {entry.gap && (
                          <p className="project-table-gap">
                            <span className="sr-only">Brak w opisie: </span>
                            {entry.gap}
                          </p>
                        )}
                        <p className="project-table-project">
                          {entry.nda ? "Projekt objęty NDA" : shorten(entry.project)}
                        </p>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="project-table-note">
        Znaczniki i pytania przygotowane w prototypie (symulacja), nie ocena modelu AI.
      </p>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Zaproś na rozmowę (${chosen.length})`}
        description={`Etap zmieni się na „${stageLabels[INVITE_STAGE]}”. Każdy powód zapisze się jako notatka w historii zgłoszenia tej osoby.`}
        onConfirm={invite}
        pending={false}
        error={error}
        label="Zaproś"
        actionVariant="default"
        finalFocus={finalFocus}
      >
        <div className="invite-reasons">
          {chosen.map((a) => (
            <label className="field" htmlFor={`${fieldId}-${a.id}`} key={a.id}>
              <span>Dlaczego {firstName(a.candidateName)}?</span>
              <Textarea
                id={`${fieldId}-${a.id}`}
                ref={(element) => {
                  fields.current[a.id] = element;
                }}
                required
                rows={3}
                maxLength={12000}
                value={reasons[a.id] ?? ""}
                aria-invalid={missing.includes(a.id) || undefined}
                onChange={(e) => {
                  setReasons((current) => ({ ...current, [a.id]: e.target.value }));
                  setMissing((current) => current.filter((x) => x !== a.id));
                  setError("");
                }}
              />
            </label>
          ))}
        </div>
      </ConfirmDialog>
    </section>
  );
}
