import type { Concept, Question, VariantKind } from "../content/types.ts";

export const STUDY_MODEL_VERSION = "patate-baseline-1" as const;
export type StudyPhase = "learning" | "review" | "relearning";
export type ConceptClassification = "new" | "learning" | "needs-practice" | "mastered";
export type ConceptReason = "unseen" | "limited-evidence" | "recent-error" | "changed-content" | "independent-delayed-evidence";
export type StudySettings = { questionLimit: number | null; newConceptLimit: number | null; continuePractice?: boolean; mode?: "practice" | "knowledge-check" };
export type Schedule = {
  phase: StudyPhase;
  /** 0 is relearning, 1..n are the day-based levels. */
  level: number;
  intervalMs: number;
  dueAtMs: number;
  lastAnsweredAtMs: number;
  lastOutcome: "correct" | "incorrect";
  reviewCount: number;
  incorrectCount: number;
  /** Number of failures in the review phase, not every unsuccessful learning attempt. */
  lapses: number;
};
export type Catalog = {
  packId: string;
  contentVersion: string;
  mode: "fixture" | "release";
  questions: ReadonlyMap<string, Readonly<Question>>;
  concepts: ReadonlyMap<string, Readonly<Concept>>;
  questionIdsByConcept: ReadonlyMap<string, readonly string[]>;
  retiredQuestionIds: ReadonlySet<string>;
  retiredConceptIds: ReadonlySet<string>;
};
/** Append-only event. Epoch milliseconds are UTC; logical day is supplied by the UI. */
export type ReviewEvent = {
  eventId: string;
  sequence: number;
  presentationId: string;
  sessionId: string;
  sessionOrdinal: number;
  packId: string;
  contentVersion: string;
  schedulerVersion: typeof STUDY_MODEL_VERSION;
  questionId: string;
  questionRevision: number;
  conceptId: string;
  conceptRevision: number;
  variantKind: VariantKind;
  optionOrder: string[];
  selectedOptionId: string;
  correct: boolean;
  presentedAtMs: number;
  answeredAtMs: number;
  logicalStudyDay: string;
  previousSchedule: Schedule | null;
  nextSchedule: Schedule;
};
export type Evidence = {
  eventId: string; questionId: string; variantKind: VariantKind; logicalStudyDay: string;
  answeredAtMs: number; delayed: boolean;
};
export type QuestionProjection = {
  questionId: string; conceptId: string; questionRevision: number; conceptRevision: number;
  status: "unseen" | "revision-review" | "scheduled";
  schedule: Schedule | null;
  totalAttempts: number;
};
export type ConceptProjection = {
  conceptId: string;
  conceptRevision: number;
  classification: ConceptClassification;
  reason: ConceptReason;
  introduced: boolean;
  firstEventId: string | null;
  firstSessionId: string | null;
  lastEvent: ReviewEvent | null;
  lastCurrentEvent: ReviewEvent | null;
  lastErrorEvent: ReviewEvent | null;
  totalAttempts: number;
  currentAttempts: number;
  currentErrors: number;
  revisionInvalidatedEvidence: boolean;
  evidence: Evidence[];
  /** Descriptive first-answer observations on delayed variants, not a competence score. */
  novelChecks: {attempted:number;correct:number;latest:{questionId:string;answeredAtMs:number;correct:boolean}|null};
};
export type StudyProjection = {
  packId: string;
  contentVersion: string;
  schedulerVersion: typeof STUDY_MODEL_VERSION;
  eventCount: number;
  lastAnsweredAtMs: number | null;
  questions: Readonly<Record<string, QuestionProjection>>;
  concepts: Readonly<Record<string, ConceptProjection>>;
};
export type CandidateReason = "due" | "revision-review" | "delayed-variant" | "recovery-variant" | "new-concept" | "extra-variant" | "extra-practice" | "knowledge-check";
export type Presentation = {
  presentationId: string; sessionId: string; sessionOrdinal: number; expectedEventCount: number;
  packId: string; contentVersion: string; schedulerVersion: typeof STUDY_MODEL_VERSION;
  questionId: string; questionRevision: number; conceptId: string; conceptRevision: number;
  variantKind: VariantKind; presentedAtMs: number; offeredLogicalStudyDay: string; settings: StudySettings;
  reason: CandidateReason;
  prompt: string; options: { optionId: string; text: string }[]; assetId?: string;
};
export type SessionStats = {
  answered: number; correct: number; remaining: number | null; newConcepts: number;
  dueQuestions: number; newConceptsPaused: boolean;
};
export type SessionPlan =
  | { kind: "question"; presentation: Presentation; stats: SessionStats }
  | { kind: "stop"; reason: "session-limit" | "cooldown" | "new-concept-limit" | "backlog" | "nothing-due" | "no-control-questions"; stats: SessionStats; nextCheckAtMs: number | null };
export type AnswerInput = {
  eventId: string; presentation: Presentation; selectedOptionId: string; answeredAtMs: number; logicalStudyDay: string;
};
export type Feedback = { correct: boolean; correctOptionId: string; rationale: string; misconceptionExplanation?: string };
export type AnswerResult = {
  status: "recorded" | "already-recorded";
  event: ReviewEvent;
  events: readonly ReviewEvent[];
  projection: StudyProjection;
  /** Absent on a retry of an old content revision. */
  feedback?: Feedback;
};
export class StudyError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.name="StudyError"; this.code=code; }
}
