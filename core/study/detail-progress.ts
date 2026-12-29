import { DAY_MS, MINUTE_MS } from "./clock.ts";
import { describeStudyProgress, controlAvailability } from "./progress.ts";
import type { Catalog, ConceptClassification, ConceptReason, ReviewEvent, StudyProjection } from "./types.ts";

export type ControlState = "unintroduced" | "waiting" | "ready" | "exhausted";
export type ConceptProgress = Readonly<{
  conceptId: string;
  classification: ConceptClassification;
  reason: ConceptReason;
  attempts: number;
  currentAttempts: number;
  currentErrors: number;
  questionCount: number;
  answeredVariants: number;
  dueQuestions: number;
  nextReviewAtMs: number | null;
  lastAnsweredAtMs: number | null;
  evidenceQuestions: number;
  evidenceDays: number;
  delayedFirstAnswers: Readonly<{
    attempted: number; correct: number;
    latest: Readonly<{answeredAtMs: number; correct: boolean}> | null;
  }>;
  control: Readonly<{state: ControlState; unansweredVariants: number; earliestAtMs: number | null}>;
}>;

/** Read-only, descriptive view of the existing verified reducer. The caller
 * supplies a single replay snapshot and its verified ledger from the same
 * serialized runtime. No question text, answers, option IDs or mutable
 * schedules leave this view; neither selection nor replay rules are changed. */
export function describeDetailedStudyProgress(catalog: Catalog, projection: StudyProjection,
  verifiedEvents: readonly ReviewEvent[], nowMs: number, logicalStudyDay: string) {
  const summary = describeStudyProgress(catalog, projection, nowMs, logicalStudyDay);
  const availability = controlAvailability(catalog, projection, nowMs, logicalStudyDay);
  const ready = new Set(availability.ready.map(x => x.conceptId));
  const concepts = [...catalog.concepts.keys()].map((id): ConceptProgress => {
    const c = projection.concepts[id];
    const qs = (catalog.questionIdsByConcept.get(id) ?? []).map(qid => projection.questions[qid]);
    const unanswered = qs.filter(q => q.totalAttempts === 0).length;
    const due = qs.filter(q => q.status === "revision-review" ||
      (q.schedule && q.schedule.dueAtMs <= nowMs)).length;
    const scheduled = qs.flatMap(q => q.schedule && q.schedule.dueAtMs > nowMs ? [q.schedule.dueAtMs] : []);
    const state: ControlState = !unanswered ? "exhausted" : !c.lastCurrentEvent || !c.lastEvent ? "unintroduced" :
      ready.has(id) ? "ready" : "waiting";
    const latest = c.novelChecks.latest;
    return Object.freeze({
      conceptId:id, classification:c.classification, reason:c.reason,
      attempts:c.totalAttempts, currentAttempts:c.currentAttempts, currentErrors:c.currentErrors,
      questionCount:qs.length, answeredVariants:qs.length-unanswered, dueQuestions:due,
      nextReviewAtMs:scheduled.length ? Math.min(...scheduled) : null,
      lastAnsweredAtMs:c.lastEvent?.answeredAtMs ?? null,
      evidenceQuestions:c.evidence.length, evidenceDays:new Set(c.evidence.map(e=>e.logicalStudyDay)).size,
      delayedFirstAnswers:Object.freeze({attempted:c.novelChecks.attempted, correct:c.novelChecks.correct,
        latest:latest ? Object.freeze({answeredAtMs:latest.answeredAtMs, correct:latest.correct}) : null}),
      control:Object.freeze({state, unansweredVariants:unanswered,
        earliestAtMs:state==="waiting" ? Math.max(c.lastEvent!.answeredAtMs+DAY_MS, nowMs+MINUTE_MS) : null}),
    });
  });
  const today = verifiedEvents.reduce((count,e)=>count+Number(e.logicalStudyDay===logicalStudyDay),0);
  return Object.freeze({summary, logicalStudyDay, asOfMs:nowMs, todayAnswers:today, concepts:Object.freeze(concepts)});
}
export type DetailedStudyProgress = ReturnType<typeof describeDetailedStudyProgress>;
