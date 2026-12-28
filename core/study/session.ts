import { canonical } from "../content/schema-validator.ts";
import { asciiCompare, assertLogicalDay, DAY_MS, requireTime, validEntityId, validId } from "./clock.ts";
import { presentationId, projectStudy, summarizeStudy } from "./ledger.ts";
import { controlAvailability } from "./progress.ts";
import { advanceSchedule, RECOVERY_MS } from "./schedule.ts";
import { STUDY_MODEL_VERSION, StudyError } from "./types.ts";
import type { AnswerInput, AnswerResult, CandidateReason, Catalog, ConceptProjection, Feedback, Presentation, ReviewEvent, SessionPlan, SessionStats, StudyProjection, StudySettings } from "./types.ts";
import type { Question } from "../content/types.ts";

export const STUDY_SELECTION_VERSION="patate-selection-2e";
export const DEFAULT_STUDY_SETTINGS:Readonly<StudySettings>=Object.freeze({questionLimit:null,newConceptLimit:null,continuePractice:true});
/** Two intervening presentations from other concepts can permit a short
 * recovery variant, but never turn it into delayed mastery evidence. */
const MIN_INTERVENING=2;
export const KNOWLEDGE_CHECK_SETTINGS:Readonly<StudySettings>=Object.freeze({questionLimit:null,newConceptLimit:null,continuePractice:false,mode:"knowledge-check"});
type Candidate={questionId:string;conceptId:string;reason:CandidateReason;rank:number;dueKey:number;need:number;preference:number;unmet:number};
const REASONS={ "revision-review":0,"delayed-variant":1,"recovery-variant":1,"due":2,"new-concept":3 } as const;

function normalizedSettings(settings:StudySettings):StudySettings{
  const q=settings?.questionLimit,n=settings?.newConceptLimit;
  if(!settings||!(q===null||(typeof q==="number"&&Number.isSafeInteger(q)&&q>=1))||
     !(n===null||(typeof n==="number"&&Number.isSafeInteger(n)&&n>=0))||
     (q!==null&&n!==null&&n>q)||
     (settings.continuePractice!==undefined&&typeof settings.continuePractice!=="boolean")||
     (settings.mode!==undefined&&settings.mode!=="practice"&&settings.mode!=="knowledge-check")||
     (settings.mode==="knowledge-check"&&settings.continuePractice===true))
    throw new StudyError("invalid-settings","Tak måste vara positiva heltal (nya koncept kan vara 0) eller null för obegränsat.");
  return {questionLimit:q,newConceptLimit:n,continuePractice:settings.mode==="knowledge-check"?false:settings.continuePractice??(q===null&&n===null),...(settings.mode?{mode:settings.mode}:{})};
}
function sortedOptions(q:Readonly<Question>,seed:string):{optionId:string;text:string}[]{
  const options=q.options.map(o=>({optionId:o.optionId,text:o.text}));
  if(!q.shuffleAllowed)return options;
  // Stable deterministic shuffle. Not a security boundary or random estimator.
  let state=2166136261;
  for(let i=0;i<seed.length;i++)state=Math.imul(state^seed.charCodeAt(i),16777619)>>>0;
  if(state===0)state=0x9e3779b9;
  for(let i=options.length-1;i>0;i--){
    state^=state<<13;state^=state>>>17;state^=state<<5;state>>>=0;
    const j=state%(i+1);[options[i],options[j]]=[options[j],options[i]];
  }
  return options;
}
function compareCandidate(a:Candidate,b:Candidate){
  return a.rank-b.rank||a.dueKey-b.dueKey||a.need-b.need||a.unmet-b.unmet||a.preference-b.preference||asciiCompare(a.conceptId,b.conceptId)||asciiCompare(a.questionId,b.questionId);
}
function pickVariant(catalog:Catalog,ids:string[],last:ReviewEvent|null,concept:ConceptProjection):string|undefined{
  const practiced=new Set(concept.evidence.map(e=>e.questionId));
  return ids.sort((a,b)=>{
    const x=catalog.questions.get(a)!,y=catalog.questions.get(b)!;
    const score=(q:Readonly<Question>)=>(q.questionId===last?.questionId?4:0)+(practiced.has(q.questionId)?2:0)+(q.variantKind===last?.variantKind?1:0);
    return score(x)-score(y)||asciiCompare(a,b);
  })[0];
}
function pickFirst(catalog:Catalog,ids:readonly string[]):string|undefined{
  const order=(q:Readonly<Question>)=>q.variantKind==="definition"?0:q.variantKind==="terminology"?1:2;
  return [...ids].sort((a,b)=>order(catalog.questions.get(a)!)-order(catalog.questions.get(b)!)||asciiCompare(a,b))[0];
}
/** @internal: requires a verified projection of exactly these events. */
export function nextWithProjection(catalog:Catalog,events:readonly ReviewEvent[],projection:StudyProjection,sessionId:string,nowMs:number,logicalStudyDay:string,settings:StudySettings):SessionPlan{
  if(!validId(sessionId))throw new StudyError("invalid-session","Ogiltigt sessions-ID.");
  requireTime(nowMs,"Nu");assertLogicalDay(logicalStudyDay,nowMs);
  settings=normalizedSettings(settings);
  const summary=summarizeStudy(catalog,projection,nowMs);
  const sessionEvents=events.filter(e=>e.sessionId===sessionId);
  const first=new Map<string,string>();
  for(const e of events)if(!first.has(e.conceptId))first.set(e.conceptId,e.sessionId);
  const newConcepts=[...first.values()].filter(id=>id===sessionId).length,remaining=settings.questionLimit===null?null:Math.max(0,settings.questionLimit-sessionEvents.length);
  const atNewLimit=settings.newConceptLimit!==null&&newConcepts>=settings.newConceptLimit;
  const dueIds=new Set(summary.dueQuestionIds),backlog=remaining!==null&&remaining>0&&dueIds.size>=remaining;
  const stats:SessionStats={answered:sessionEvents.length,correct:sessionEvents.filter(e=>e.correct).length,remaining,newConcepts,dueQuestions:dueIds.size,newConceptsPaused:backlog};
  const stop=(reason:Extract<SessionPlan,{kind:"stop"}>["reason"],nextCheckAtMs:number|null):SessionPlan=>({kind:"stop",reason,stats,nextCheckAtMs});
  if(remaining===0)return stop("session-limit",null);
  const candidates:Candidate[]=[];
  let earliest:number|null=null,blockedSpacing=false,hasNew=false;
  const lastQuestionExposure=new Map<string,number>();
  for(const event of events)lastQuestionExposure.set(event.questionId,event.sequence);
  const updateEarliest=(ms:number)=>{if(ms>nowMs&&(earliest===null||ms<earliest))earliest=ms;};
  if(settings.mode==="knowledge-check"){
    const available=controlAvailability(catalog,projection,nowMs,logicalStudyDay);
    if(!available.ready.length)return stop("no-control-questions",available.nextCheckAtMs);
    const target=available.ready[0],concept=projection.concepts[target.conceptId];
    const id=pickVariant(catalog,[...target.questionIds],concept.lastEvent,concept)!;
    candidates.push({questionId:id,conceptId:concept.conceptId,reason:"knowledge-check",rank:0,dueKey:target.lastAtMs,need:0,preference:0,unmet:0});
  }else for(const concept of Object.values(projection.concepts)){
    const ids=catalog.questionIdsByConcept.get(concept.conceptId)||[];
    if(!ids.length)continue;
    const last=concept.lastEvent;
    if(!concept.introduced){
      hasNew=true;
      if(backlog||atNewLimit)continue;
      const id=pickFirst(catalog,ids);if(!id)continue;
      const prereqs=catalog.concepts.get(concept.conceptId)!.prerequisiteIds;
      const unmet=prereqs.filter(p=>projection.concepts[p]?.classification!=="mastered").length;
      // Soft priority, not a permanent mastery gate.
      candidates.push({questionId:id,conceptId:concept.conceptId,reason:"new-concept",rank:2,dueKey:Number.MAX_SAFE_INTEGER,need:1,preference:0,unmet});
      continue;
    }
    const due=ids.filter(id=>dueIds.has(id));
    const unseen=ids.filter(id=>projection.questions[id].status==="unseen");
    if(!last)throw new StudyError("invalid-projection","Introducerat koncept utan historik.");
    let intervening=0;
    // Sequence is one-based; following event starts at array index sequence.
    // Once two other concept answers occurred, the short spacing gate is satisfied.
    for(let i=events.length-1;i>=last.sequence&&intervening<MIN_INTERVENING;i--)if(events[i].conceptId!==concept.conceptId)intervening++;
    const shortReady=nowMs-last.answeredAtMs>=RECOVERY_MS||intervening>=MIN_INTERVENING;
    const delayed=nowMs-last.answeredAtMs>=DAY_MS&&logicalStudyDay!==last.logicalStudyDay;
    for(const id of ids){
      const schedule=projection.questions[id].schedule;
      if(schedule&&schedule.dueAtMs>nowMs)updateEarliest(Math.max(schedule.dueAtMs,shortReady?nowMs:last.answeredAtMs+RECOVERY_MS));
    }
    if(unseen.length&&!delayed)updateEarliest(Math.max(last.answeredAtMs+DAY_MS,nowMs+RECOVERY_MS));
    // An unseen or genuinely due attempt may trigger an alternate recovery
    // item. A wrong *early repeat* may reset its schedule, but may not spawn
    // yet another preferential early repeat. Otherwise several weak concepts
    // can cycle forever, displacing overdue and genuinely new questions.
    const recoveryTrigger=last.previousSchedule===null||last.previousSchedule.dueAtMs<=last.presentedAtMs;
    const recoveryAvailable=!backlog&&!last.correct&&recoveryTrigger&&ids.some(id=>id!==last.questionId&&!dueIds.has(id));
    if(!shortReady){
      if(due.length||recoveryAvailable||settings.continuePractice){
        blockedSpacing=true;updateEarliest(last.answeredAtMs+RECOVERY_MS);
      }
      continue;
    }
    const dueKey=(id:string)=>projection.questions[id].schedule?.dueAtMs??nowMs;
    const conceptDue=due.reduce((old,id)=>Math.min(old,dueKey(id)),Number.MAX_SAFE_INTEGER);
    const need=concept.classification==="needs-practice"?0:1;
    for(const id of due){
      const reason=projection.questions[id].status==="revision-review"?"revision-review":"due";
      candidates.push({questionId:id,conceptId:concept.conceptId,reason,rank:0,dueKey:dueKey(id),need,preference:REASONS[reason]+(id===last.questionId?1:0),unmet:0});
    }
    // When the due queue fills all remaining slots, do not introduce variant
    // expansion or unseen concepts. Real due repetitions remain first.
    if(backlog)continue;
    if(delayed&&unseen.length){
      const id=pickVariant(catalog,[...unseen],last,concept)!;
      candidates.push({questionId:id,conceptId:concept.conceptId,reason:"delayed-variant",rank:due.length?0:1,dueKey:conceptDue,need,preference:REASONS["delayed-variant"],unmet:0});
    }
    // Alternate recovery after a qualifying failure; a failed early repeat
    // cannot recursively reopen the priority. An unseen variant remains finite.
    if(recoveryAvailable){
      const alternatives=ids.filter(id=>id!==last.questionId&&!dueIds.has(id));
      const id=pickVariant(catalog,alternatives,last,concept);
      if(id)candidates.push({questionId:id,conceptId:concept.conceptId,reason:"recovery-variant",rank:due.length?0:1,dueKey:conceptDue,need,preference:REASONS["recovery-variant"],unmet:0});
    }
    // Intensive practice is a fallback, never a priority over real reviews,
    // delayed variants, recovery or genuinely new concepts. The existing
    // evidence and interval rules still apply to every answer.
    if(settings.continuePractice){
      if(unseen.length){
        const id=pickVariant(catalog,[...unseen],last,concept)!;
        candidates.push({questionId:id,conceptId:concept.conceptId,reason:"extra-variant",rank:3,dueKey:last.sequence,need,preference:0,unmet:0});
      }
      for(const id of ids){
        if(projection.questions[id].status==="unseen"||dueIds.has(id))continue;
        candidates.push({questionId:id,conceptId:concept.conceptId,reason:"extra-practice",rank:4,dueKey:lastQuestionExposure.get(id)??last.sequence,need,preference:id===last.questionId?1:0,unmet:0});
      }
    }
  }
  candidates.sort(compareCandidate);
  const chosen=candidates[0];
  if(!chosen){
    if(blockedSpacing)return stop(backlog?"backlog":"cooldown",earliest);
    if(hasNew&&atNewLimit)return stop("new-concept-limit",earliest);
    if(backlog)return stop("backlog",earliest);
    return stop("nothing-due",earliest);
  }
  const q=catalog.questions.get(chosen.questionId)!,c=catalog.concepts.get(chosen.conceptId)!;
  const sessionOrdinal=sessionEvents.length+1,pid=presentationId(sessionId,sessionOrdinal,events.length);
  const presentation:Presentation={presentationId:pid,sessionId,sessionOrdinal,expectedEventCount:events.length,packId:catalog.packId,contentVersion:catalog.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,
    questionId:q.questionId,questionRevision:q.revision,conceptId:q.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,presentedAtMs:nowMs,offeredLogicalStudyDay:logicalStudyDay,settings,reason:chosen.reason,
    prompt:q.prompt,options:sortedOptions(q,pid+":"+q.questionId),...(q.assetId?{assetId:q.assetId}:{})};
  return {kind:"question",presentation,stats};
}
/** A deterministic session plan based on the ledger and explicit clock, no persistence. */
export function planNextQuestion(catalog:Catalog,events:readonly ReviewEvent[],input:{sessionId:string;nowMs:number;logicalStudyDay:string;settings?:StudySettings}):SessionPlan{
  const projection=projectStudy(catalog,events);
  return nextWithProjection(catalog,events,projection,input.sessionId,input.nowMs,input.logicalStudyDay,input.settings??DEFAULT_STUDY_SETTINGS);
}
function feedbackFor(catalog:Catalog,event:ReviewEvent):Feedback|undefined{
  const q=catalog.questions.get(event.questionId),c=catalog.concepts.get(event.conceptId);
  if(!q||!c||q.revision!==event.questionRevision||c.revision!==event.conceptRevision)return undefined;
  const explanation=q.options.find(o=>o.optionId===event.selectedOptionId)?.misconceptionExplanation;
  return {correct:event.correct,correctOptionId:q.correctOptionId,rationale:q.rationale,...(!event.correct&&explanation?{misconceptionExplanation:explanation}:{})};
}
/** @internal: only call after validating the exact offered plan, answer identity and timestamps.
 * Synthetic simulation cross-checks this path against normal public submission. */
export function eventFromVerifiedOffer(catalog:Catalog,projection:StudyProjection,input:AnswerInput):ReviewEvent{
  const p=input.presentation;
  const q=catalog.questions.get(p.questionId)!;
  if(!q.options.some(o=>o.optionId===input.selectedOptionId))throw new StudyError("invalid-answer","Alternativet finns inte i frågan.");
  const previousSchedule=projection.questions[q.questionId].schedule,correct=input.selectedOptionId===q.correctOptionId;
  const event:ReviewEvent={eventId:input.eventId,sequence:projection.eventCount+1,presentationId:p.presentationId,sessionId:p.sessionId,sessionOrdinal:p.sessionOrdinal,packId:catalog.packId,contentVersion:catalog.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,
    questionId:p.questionId,questionRevision:p.questionRevision,conceptId:p.conceptId,conceptRevision:p.conceptRevision,variantKind:p.variantKind,optionOrder:p.options.map(o=>o.optionId),selectedOptionId:input.selectedOptionId,correct,presentedAtMs:p.presentedAtMs,answeredAtMs:input.answeredAtMs,logicalStudyDay:input.logicalStudyDay,
    previousSchedule:previousSchedule?structuredClone(previousSchedule):null,nextSchedule:advanceSchedule(previousSchedule,correct,input.answeredAtMs)};
  return event;
}
/**
 * @internal: validate answer against a verified matching cursor projection. Returns a prepared event, not a commit.
 * A storage adapter must commit the event using unique IDs and compare-and-swap
 * on expectedEventCount inside one transaction; this pure function alone
 * cannot arbitrate simultaneous processes.
 */
export function prepareAnswer(catalog:Catalog,events:readonly ReviewEvent[],projection:StudyProjection,input:AnswerInput):Pick<AnswerResult,"status"|"event"|"feedback">{
  const p=input?.presentation;
  if(!p||typeof p!=="object"||!validId(input.eventId)||!validEntityId(input.selectedOptionId,"option"))throw new StudyError("invalid-answer","Ogiltigt svar eller ID.");
  const byId=events.find(e=>e.eventId===input.eventId),byPresentation=events.find(e=>e.presentationId===p.presentationId);
  if(byId&&byId!==byPresentation)throw new StudyError("event-conflict","Event-ID tillhör ett annat svar.");
  if(byPresentation){
    if(byPresentation.sessionOrdinal!==p.sessionOrdinal||byPresentation.sequence!==p.expectedEventCount+1||byPresentation.schedulerVersion!==p.schedulerVersion||byPresentation.variantKind!==p.variantKind||byPresentation.presentedAtMs!==p.presentedAtMs||canonical(byPresentation.optionOrder)!==canonical(p.options?.map(o=>o.optionId))||byPresentation.sessionId!==p.sessionId||byPresentation.packId!==p.packId||byPresentation.contentVersion!==p.contentVersion||byPresentation.questionId!==p.questionId||byPresentation.questionRevision!==p.questionRevision||byPresentation.conceptId!==p.conceptId||byPresentation.conceptRevision!==p.conceptRevision||byPresentation.selectedOptionId!==input.selectedOptionId)
      throw new StudyError("presentation-conflict","Presentationen har redan ett annat registrerat svar.");
    const event=structuredClone(byPresentation);
    return {status:"already-recorded",event,feedback:feedbackFor(catalog,event)};
  }
  if(p.expectedEventCount!==events.length||p.packId!==catalog.packId||p.contentVersion!==catalog.contentVersion||p.schedulerVersion!==STUDY_MODEL_VERSION)throw new StudyError("stale-presentation","Presentationen är inaktuell. Hämta nästa fråga igen.");
  requireTime(input.answeredAtMs,"Svarstid");assertLogicalDay(input.logicalStudyDay,input.answeredAtMs);requireTime(p.presentedAtMs,"Presentationstid");
  if(input.answeredAtMs<p.presentedAtMs||(projection.lastAnsweredAtMs!==null&&input.answeredAtMs<projection.lastAnsweredAtMs))throw new StudyError("clock-rollback","Svaret ligger före presentationen eller föregående svar.");
  // Re-run the exact plan at the original offer time, not the later answer time.
  const expected=nextWithProjection(catalog,events,projection,p.sessionId,p.presentedAtMs,p.offeredLogicalStudyDay,p.settings);
  if(expected.kind!=="question"||canonical(expected.presentation)!==canonical(p))throw new StudyError("invalid-presentation","Presentationen matchar inte den aktuella studieplanen.");
  const event=eventFromVerifiedOffer(catalog,projection,input);
  return {status:"recorded",event,feedback:feedbackFor(catalog,event)};
}

/** Reference API; complete validation/replay on every call. */
export function submitAnswer(catalog:Catalog,events:readonly ReviewEvent[],input:AnswerInput):AnswerResult{
  const projection=projectStudy(catalog,events),prepared=prepareAnswer(catalog,events,projection,input);
  if(prepared.status==="already-recorded")return {...prepared,events,projection};
  const nextEvents=[...events,prepared.event],nextProjection=projectStudy(catalog,nextEvents);
  return {...prepared,events:nextEvents,projection:nextProjection};
}
