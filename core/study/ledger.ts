import { canonical } from "../content/schema-validator.ts";
import { asciiCompare, assertLogicalDay, compareVersion, DAY_MS, requireTime, validEntityId, validId, validRevision, validVersion } from "./clock.ts";
import { revisionPolicyFor } from "./revision-bank.ts";
import { advanceSchedule } from "./schedule.ts";
import { STUDY_MODEL_VERSION, StudyError } from "./types.ts";
import type { Catalog, ConceptProjection, Evidence, QuestionProjection, ReviewEvent, Schedule, StudyProjection } from "./types.ts";

const variants=new Set(["definition","mechanism","identification","visual-identification","application","cause-effect","terminology","culture","safety"]);
export function presentationId(sessionId:string,ordinal:number,priorEventCount:number):string{return "p."+sessionId+"."+ordinal+"."+priorEventCount;}
const keyOf=(e:ReviewEvent)=>[e.questionId,e.questionRevision,e.conceptId,e.conceptRevision].join(":");
const isRecord=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const historyError=(message:string):never=>{throw new StudyError("invalid-history",message);};

function validateEventShape(e:ReviewEvent){
  if(!isRecord(e))historyError("Historiken innehåller en ogiltig post.");
  if(!validId(e.eventId)||!validId(e.sessionId))historyError("Ogiltigt event- eller sessions-ID.");
  if(!Number.isSafeInteger(e.sequence)||e.sequence<1||!Number.isSafeInteger(e.sessionOrdinal)||e.sessionOrdinal<1)historyError("Ogiltig sekvens eller sessionsordning.");
  if(e.presentationId!==presentationId(e.sessionId,e.sessionOrdinal,e.sequence-1))historyError("Presentations-ID matchar inte sekvensen.");
  if(!validEntityId(e.packId,"pack")||!validVersion(e.contentVersion))historyError("Ogiltig paketidentitet.");
  if(e.schedulerVersion!==STUDY_MODEL_VERSION)throw new StudyError("unsupported-model","Historiken har annan repetitionsmodell; en explicit migrering behövs.");
  if(!validEntityId(e.questionId,"question")||!validEntityId(e.conceptId,"concept")||!validRevision(e.questionRevision)||!validRevision(e.conceptRevision)||!variants.has(e.variantKind))historyError("Ogiltig kunskapsreferens i historiken.");
  if(!Array.isArray(e.optionOrder)||e.optionOrder.length!==4||e.optionOrder.some(id=>!validEntityId(id,"option"))||new Set(e.optionOrder).size!==4||!e.optionOrder.includes(e.selectedOptionId)||typeof e.correct!=="boolean")historyError("Ogiltigt svar eller alternativordning i historiken.");
  requireTime(e.presentedAtMs,"Presentationstid");requireTime(e.answeredAtMs,"Svarstid");assertLogicalDay(e.logicalStudyDay,e.answeredAtMs);
  if(e.presentedAtMs>e.answeredAtMs)historyError("Svar registrerat före presentation.");
}

function initConcept(catalog:Catalog,conceptId:string):ConceptProjection{
  return {conceptId,conceptRevision:catalog.concepts.get(conceptId)!.revision,classification:"new",reason:"unseen",introduced:false,firstEventId:null,firstSessionId:null,lastEvent:null,lastCurrentEvent:null,lastErrorEvent:null,totalAttempts:0,currentAttempts:0,currentErrors:0,revisionInvalidatedEvidence:false,evidence:[],novelChecks:{attempted:0,correct:0,latest:null}};
}
function classify(c:ConceptProjection,pendingRevision=false){
  if(!c.introduced){c.classification="new";c.reason="unseen";return;}
  if(pendingRevision){c.classification="needs-practice";c.reason="changed-content";return;}
  const days=new Set(c.evidence.map(e=>e.logicalStudyDay));
  const latest=c.evidence.at(-1);
  if(c.evidence.length>=2&&days.size>=2&&latest?.delayed){c.classification="mastered";c.reason="independent-delayed-evidence";return;}
  if(c.lastErrorEvent){c.classification="needs-practice";c.reason="recent-error";return;}
  if(c.revisionInvalidatedEvidence){c.classification="needs-practice";c.reason="changed-content";return;}
  c.classification="learning";c.reason="limited-evidence";
}

/**
 * Internal streaming replay cursor for synthetic simulation and full replay.
 * Same validation and reducer for every event. The catalog is fixed for the
 * cursor lifetime; rebuild after content changes. Snapshot copies cannot
 * mutate its state. This is not a trusted persisted checkpoint or database.
 */
export function createStudyReplayCursor(catalog:Catalog){
  const policy=revisionPolicyFor(catalog);
  // Pending repeats are derived, never persisted or counted as new answers.
  const pendingByConcept=new Map<string,Set<string>>();
  const qs:Record<string,QuestionProjection>=Object.create(null),cs:Record<string,ConceptProjection>=Object.create(null);
  for(const [id,q] of catalog.questions)qs[id]={questionId:id,conceptId:q.conceptId,questionRevision:q.revision,conceptRevision:catalog.concepts.get(q.conceptId)!.revision,status:"unseen",schedule:null,totalAttempts:0};
  for(const id of catalog.concepts.keys())cs[id]=initConcept(catalog,id);
  const eventIds=new Set<string>(),presentationIds=new Set<string>(),ordinals=new Map<string,number>(),schedules=new Map<string,Schedule>();
  const lastQuestionRevision=new Map<string,number>(),lastConceptRevision=new Map<string,number>();
  let lastTime:number|null=null,lastContentVersion:string|null=null,eventCount=0;
  function append(raw:ReviewEvent){
    validateEventShape(raw);
    const e=structuredClone(raw);
    if(e.sequence!==eventCount+1)historyError("Historikens sekvenser måste vara sammanhängande.");
    if(eventIds.has(e.eventId)||presentationIds.has(e.presentationId))historyError("Duplicerat event eller presentation.");
    const ordinal=(ordinals.get(e.sessionId)||0)+1;
    if(e.sessionOrdinal!==ordinal)historyError("Sessionsordningen är inte sammanhängande.");
    if(e.packId!==catalog.packId||compareVersion(e.contentVersion,catalog.contentVersion)>0)historyError("Historiken tillhör annat paket eller en nyare innehållsversion.");
    if(lastContentVersion!==null&&compareVersion(e.contentVersion,lastContentVersion)<0)historyError("Innehållsversionen går bakåt inom historiken.");
    if(lastTime!==null&&(e.answeredAtMs<lastTime||e.presentedAtMs<lastTime))throw new StudyError("clock-rollback","Historikens klocka eller presentationsordning går bakåt.");
    if(e.questionRevision<(lastQuestionRevision.get(e.questionId)||0)||e.conceptRevision<(lastConceptRevision.get(e.conceptId)||0))historyError("Postrevisionen går bakåt inom historiken.");

    const q=catalog.questions.get(e.questionId),c=catalog.concepts.get(e.conceptId);
    if(!q&&!catalog.retiredQuestionIds.has(e.questionId))historyError("Historiken refererar till ett okänt fråge-ID.");
    if(!c&&!catalog.retiredConceptIds.has(e.conceptId))historyError("Historiken refererar till ett okänt koncept-ID.");
    if(q&&(e.conceptId!==q.conceptId||e.questionRevision>q.revision))historyError("Historiken har en ogiltig frågekoppling eller en nyare frågerevision.");
    if(c&&e.conceptRevision>c.revision)historyError("Historiken har en nyare konceptrevision.");
    if(q&&e.questionRevision===q.revision){
      const ids=q.options.map(o=>o.optionId);
      if(e.variantKind!==q.variantKind||ids.some(id=>!e.optionOrder.includes(id))||(!q.shuffleAllowed&&ids.some((id,j)=>id!==e.optionOrder[j]))||e.correct!==(e.selectedOptionId===q.correctOptionId))historyError("Sparat svar stämmer inte med oförändrad frågerevision.");
    }
    // With a pinned release policy, verify against the exact *source* even
    // if the new revision happens to have the same facit ID. Old event
    // schedules always use their original revision key; target events use
    // the effective inherited schedule. No event object is re-keyed.
    const eligible=policy?.isCurrent(e);
    const key=keyOf(e),previous=policy&&e.contentVersion===catalog.contentVersion?qs[e.questionId].schedule:schedules.get(key)||null;
    const after=advanceSchedule(previous,e.correct,e.answeredAtMs);
    if(canonical(e.previousSchedule)!==canonical(previous)||canonical(e.nextSchedule)!==canonical(after))historyError("Sparat schematillstånd kan inte reproduceras.");
    // Commit cursor bookkeeping only after all fallible validations.
    eventIds.add(e.eventId);presentationIds.add(e.presentationId);ordinals.set(e.sessionId,ordinal);
    lastTime=e.answeredAtMs;lastContentVersion=e.contentVersion;
    lastQuestionRevision.set(e.questionId,e.questionRevision);lastConceptRevision.set(e.conceptId,e.conceptRevision);
    eventCount++;
    schedules.set(key,after);
    const current=eligible??(!!q&&!!c&&e.questionRevision===q.revision&&e.conceptRevision===c.revision);
    const firstAnswer=!!q&&qs[q.questionId].totalAttempts===0;
    if(q){
      const state=qs[q.questionId];state.totalAttempts++;
      if(current){state.status="scheduled";state.schedule=after;}
      else if(!state.schedule)state.status="revision-review";
    }
    if(!c)return;
    const state=cs[c.conceptId],prior=state.lastEvent;
    state.totalAttempts++;
    if(!state.introduced){state.introduced=true;state.firstEventId=e.eventId;state.firstSessionId=e.sessionId;}
    state.lastEvent=e;
    let pending=pendingByConcept.get(c.conceptId);
    if(!current){
      state.revisionInvalidatedEvidence=true;
      if(policy){if(!pending){pending=new Set();pendingByConcept.set(c.conceptId,pending);}pending.add(e.questionId);}
      classify(state,!!pending?.size);return;
    }
    if(policy&&e.contentVersion===catalog.contentVersion&&pending){
      pending.delete(e.questionId);
      state.revisionInvalidatedEvidence=pending.size>0;
    }
    // First recorded answer to this ID, after prior current-revision study.
    // Time is measured at offer, so dwelling on an item cannot manufacture delay.
    // A prior unrecorded preview cannot be ruled out; this is not a blind test.
    if(firstAnswer&&state.lastCurrentEvent&&prior&&e.logicalStudyDay!==prior.logicalStudyDay&&e.presentedAtMs-prior.answeredAtMs>=DAY_MS){
      state.novelChecks.attempted++;
      if(e.correct)state.novelChecks.correct++;
      state.novelChecks.latest={questionId:e.questionId,answeredAtMs:e.answeredAtMs,correct:e.correct};
    }
    state.currentAttempts++;
    state.lastCurrentEvent=e;
    if(!e.correct){
      // A failure invalidates the accumulated independent evidence for
      // current mastery, without deleting any review event.
      state.currentErrors++;state.lastErrorEvent=e;state.evidence=[];classify(state,!!pending?.size);return;
    }
    const delayed=!!prior&&e.logicalStudyDay!==prior.logicalStudyDay&&e.answeredAtMs-prior.answeredAtMs>=DAY_MS;
    if(!prior||delayed){
      const evidence:Evidence={eventId:e.eventId,questionId:e.questionId,variantKind:e.variantKind,logicalStudyDay:e.logicalStudyDay,answeredAtMs:e.answeredAtMs,delayed};
      // One independent observation per distinct question, latest qualifying one.
      state.evidence=state.evidence.filter(x=>x.questionId!==e.questionId);
      state.evidence.push(evidence);
    }
    classify(state,!!pending?.size);
  }
  function snapshot():StudyProjection{
    // Copy nested state including schedules and evidence. Keep null-prototype ID maps.
    const questions=Object.assign(Object.create(null),structuredClone(qs));
    const concepts=Object.assign(Object.create(null),structuredClone(cs));
    return {packId:catalog.packId,contentVersion:catalog.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,eventCount,lastAnsweredAtMs:lastTime,questions,concepts};
  }
  return {append,snapshot};
}

/** Rebuild derived progress from append-only review events using the same
 * validator/reducer as streaming replay. Historic correctness stays intact. */
export function projectStudy(catalog:Catalog,events:readonly ReviewEvent[]):StudyProjection{
  if(!Array.isArray(events))historyError("Historiken måste vara en lista.");
  const cursor=createStudyReplayCursor(catalog);
  for(const event of events)cursor.append(event);
  return cursor.snapshot();
}

/** Descriptive counts, never estimated recall probabilities. */
export function summarizeStudy(catalog:Catalog,projection:StudyProjection,nowMs:number){
  requireTime(nowMs,"Nu");
  if(projection.packId!==catalog.packId||projection.contentVersion!==catalog.contentVersion)throw new StudyError("stale-projection","Fel innehållsversion i projektionen.");
  if(projection.lastAnsweredAtMs!==null&&nowMs<projection.lastAnsweredAtMs)throw new StudyError("clock-rollback","Studieklockan går bakåt.");
  const dueIds=Object.values(projection.questions).filter(q=>q.status==="revision-review"||(q.schedule!==null&&q.schedule.dueAtMs<=nowMs)).map(q=>q.questionId).sort(asciiCompare);
  const classifications={new:0,learning:0,"needs-practice":0,mastered:0};
  for(const c of Object.values(projection.concepts))classifications[c.classification]++;
  return {dueQuestionIds:dueIds,concepts:classifications,totalConcepts:catalog.concepts.size,studiedConcepts:catalog.concepts.size-classifications.new,totalEvents:projection.eventCount};
}
