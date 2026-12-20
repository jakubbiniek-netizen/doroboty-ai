import { describe, expect, it } from "vitest";
import {
  candidatesHref,
  comparisonRows,
  comparisonUnavailableReason,
  initialState,
  inStageGroup,
  stageGroupCounts,
  transition,
  stateSchema,
  type State,
} from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(initialState().applications.length);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("invites several reviewed applications atomically with a reason per application", () => {
    const s = as(initialState(), "employer-brightlabs");
    const comparison = s.applications.filter((x) => x.projectCard);
    expect(comparison).toHaveLength(5);
    expect(comparison.every((x) => x.stage === "reviewed")).toBe(true);
    const [kuba, bartek] = comparison;
    const later = "2026-12-15T10:00:00.000Z";
    const invited = transition(
      s,
      {
        type: "stage_many",
        stage: "interview_invited",
        items: [
          { applicationId: kuba.id, note: "  Indeks i ewaluacja opisane konkretnie.  " },
          { applicationId: bartek.id, note: "Szczegóły NDA na rozmowie." },
        ],
      },
      later,
    );
    const lastEvent = (id: string) => invited.applications.find((x) => x.id === id)!.events.at(-1);
    expect(lastEvent(kuba.id)).toEqual({
      stage: "interview_invited",
      at: later,
      note: "Indeks i ewaluacja opisane konkretnie.",
    });
    expect(lastEvent(bartek.id)).toEqual({
      stage: "interview_invited",
      at: later,
      note: "Szczegóły NDA na rozmowie.",
    });
    expect(invited.applications.find((x) => x.id === comparison[2].id)?.stage).toBe("reviewed");
    const batch = (items: { applicationId: string; note: string }[]) => ({
      type: "stage_many" as const,
      stage: "interview_invited" as const,
      items,
    });
    // Every reason is required.
    expect(() =>
      transition(
        s,
        batch([
          { applicationId: kuba.id, note: "Powód" },
          { applicationId: bartek.id, note: "   " },
        ]),
      ),
    ).toThrow("Uzupełnij powód");
    // Marek's submitted application cannot skip review, so the whole batch is rejected.
    expect(() =>
      transition(
        s,
        batch([
          { applicationId: kuba.id, note: "Powód" },
          { applicationId: "application-example", note: "Powód" },
        ]),
      ),
    ).toThrow("nie jest dostępna");
    expect(() =>
      transition(
        s,
        batch([
          { applicationId: kuba.id, note: "Powód" },
          { applicationId: kuba.id, note: "Powód" },
        ]),
      ),
    ).toThrow("Wybierz kandydatów");
    expect(() =>
      transition(as(s, "employer-northstar"), batch([{ applicationId: kuba.id, note: "Powód" }])),
    ).toThrow();
  });
  it("groups stages into decision, process and closed segments", () => {
    expect(inStageGroup("submitted", "decision")).toBe(true);
    expect(inStageGroup("reviewed", "decision")).toBe(true);
    for (const stage of ["interview_invited", "first_conversation_held", "continued"] as const)
      expect(inStageGroup(stage, "process")).toBe(true);
    expect(inStageGroup("hired", "closed")).toBe(true);
    expect(inStageGroup("rejected", "closed")).toBe(true);
    expect(inStageGroup("withdrawn", "closed")).toBe(false);
    expect(inStageGroup("withdrawn", "all")).toBe(true);
    expect(
      stageGroupCounts([
        { stage: "submitted" },
        { stage: "reviewed" },
        { stage: "continued" },
        { stage: "hired" },
        { stage: "withdrawn" },
      ]),
    ).toEqual({ decision: 2, process: 1, closed: 1, all: 5 });
  });
  it("explains when the project comparison is unavailable", () => {
    const jobs = initialState().jobs;
    const withAreas = jobs.find((x) => x.experienceAreas);
    const withoutAreas = jobs.find((x) => !x.experienceAreas);
    expect(comparisonUnavailableReason(undefined)).toBe("Wybierz ofertę, aby porównać kandydatów.");
    expect(comparisonUnavailableReason(withoutAreas)).toBe(
      "Ta oferta nie ma obszarów doświadczenia.",
    );
    expect(comparisonUnavailableReason(withAreas)).toBeNull();
  });
  it("gives every BrightLabs job three experience areas listed in its description", () => {
    const s = initialState();
    const brightLabs = s.jobs.filter((x) => x.companyId === s.jobs[0].companyId);
    expect(brightLabs).toHaveLength(3);
    for (const job of brightLabs) {
      expect(job.experienceAreas).toHaveLength(3);
      expect(comparisonUnavailableReason(job)).toBeNull();
      expect(job.description).toContain("### Trzy obszary doświadczenia");
      for (const area of job.experienceAreas!) expect(job.description).toContain(area.label);
    }
  });
  it("compares a single candidate without a project card as one row with no cells", () => {
    const s = initialState();
    const job = s.jobs.find((x) => x.title === "AI Product Manager")!;
    const applications = s.applications.filter((x) => x.jobId === job.id);
    expect(applications.map((x) => x.candidateName)).toEqual(["Marek Nowak"]);
    const rows = comparisonRows(job.experienceAreas!, applications);
    expect(rows).toHaveLength(1);
    expect(rows[0].application.id).toBe("application-example");
    expect(rows[0].cells).toBeNull();
    expect(comparisonRows(job.experienceAreas!, [])).toEqual([]);
  });
  it("orders project card cells by the job's areas", () => {
    const s = initialState();
    const job = s.jobs.find((x) => x.slug === "wyszukiwarka-dokumentow")!;
    const withCards = s.applications.filter((x) => x.jobId === job.id);
    for (const row of comparisonRows(job.experienceAreas!, withCards))
      expect(row.cells!.map((cell) => cell?.areaId)).toEqual(
        job.experienceAreas!.map((area) => area.id),
      );
  });
  it("invites an application without a project card once nextStages allows it", () => {
    const s = as(initialState(), "employer-brightlabs");
    const later = "2026-12-15T10:00:00.000Z";
    const batch = {
      type: "stage_many" as const,
      stage: "interview_invited" as const,
      items: [{ applicationId: "application-example", note: "Dobre discovery." }],
    };
    // Submitted cannot skip review; after review the same batch succeeds.
    expect(() => transition(s, batch, later)).toThrow("nie jest dostępna");
    const reviewed = transition(
      s,
      { type: "stage", applicationId: "application-example", stage: "reviewed", note: "" },
      later,
    );
    const invited = transition(reviewed, batch, later);
    const marek = invited.applications.find((x) => x.id === "application-example")!;
    expect(marek.projectCard).toBeUndefined();
    expect(marek.stage).toBe("interview_invited");
    expect(marek.events.at(-1)?.note).toBe("Dobre discovery.");
  });
  it("links Moje oferty straight to the comparison only for jobs with experience areas", () => {
    const jobs = initialState().jobs;
    const withAreas = jobs.find((x) => x.experienceAreas)!;
    const withoutAreas = jobs.find((x) => !x.experienceAreas)!;
    expect(candidatesHref(withAreas)).toBe(`/app/kandydaci?oferta=${withAreas.id}&widok=tabela`);
    expect(candidatesHref(withoutAreas)).toBe(`/app/kandydaci?oferta=${withoutAreas.id}`);
  });
  it("rejects project cards that do not match the job's experience areas", () => {
    const s = initialState();
    s.applications.find((x) => x.projectCard)!.projectCard![0].areaId = "unknown";
    expect(stateSchema.safeParse(s).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});
