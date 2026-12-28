import { asciiCompare, assertLogicalDay, DAY_MS, MINUTE_MS } from "./clock.ts";
import { summarizeStudy } from "./ledger.ts";
import type { Catalog, StudyProjection } from "./types.ts";

/** Each eligible concept has up to N previously unanswered questions.
 * No promise of blind exposure: an abandoned offer leaves no review event. */
export function controlAvailability(catalog:Catalog,projection:StudyProjection,nowMs:number,logicalStudyDay:string){
  assertLogicalDay(logicalStudyDay,nowMs);
  summarizeStudy(catalog,projection,nowMs);
  const ready:{conceptId:string;questionIds:string[];lastAtMs:number}[]=[];
  let waitingConcepts=0,unansweredVariants=0,unintroducedConcepts=0;
  let nextCheckAtMs:number|null=null;
  for(const c of Object.values(projection.concepts)){
    const ids=(catalog.questionIdsByConcept.get(c.conceptId)||[]).filter(id=>projection.questions[id].totalAttempts===0);
    if(!ids.length)continue;
    if(!c.lastCurrentEvent||!c.lastEvent){unintroducedConcepts++;continue;}
    unansweredVariants+=ids.length;
    const at=c.lastEvent.answeredAtMs+DAY_MS;
    if(nowMs>=at&&logicalStudyDay!==c.lastEvent.logicalStudyDay)ready.push({conceptId:c.conceptId,questionIds:ids,lastAtMs:c.lastEvent.answeredAtMs});
    else{
      waitingConcepts++;
      const next=Math.max(at,nowMs+MINUTE_MS);
      nextCheckAtMs=nextCheckAtMs===null?next:Math.min(nextCheckAtMs,next);
    }
  }
  ready.sort((a,b)=>a.lastAtMs-b.lastAtMs||asciiCompare(a.conceptId,b.conceptId));
  return {ready,waitingConcepts,unansweredVariants,unintroducedConcepts,nextCheckAtMs};
}

/** UI-facing summary. Display actual denominators, not an inferred mastery probability.
 * "Befäst i bank" refers only to the baseline classification; separate controls
 * are first recorded delayed answers, and never an external validated exam. */
export function describeStudyProgress(catalog:Catalog,projection:StudyProjection,nowMs:number,logicalStudyDay:string){
  const summary=summarizeStudy(catalog,projection,nowMs);
  const available=controlAvailability(catalog,projection,nowMs,logicalStudyDay);
  const novel=Object.values(projection.concepts).reduce((a,c)=>({attempted:a.attempted+c.novelChecks.attempted,correct:a.correct+c.novelChecks.correct}),{attempted:0,correct:0});
  return {totalAnswers:summary.totalEvents,dueQuestions:summary.dueQuestionIds.length,studiedConcepts:summary.studiedConcepts,totalConcepts:summary.totalConcepts,
    bankStatus:{unseen:summary.concepts.new,learning:summary.concepts.learning,needsPractice:summary.concepts["needs-practice"],establishedInBank:summary.concepts.mastered},
    delayedFirstAnswers:novel,
    control:{readyConcepts:available.ready.length,waitingConcepts:available.waitingConcepts,unansweredVariants:available.unansweredVariants,unintroducedConcepts:available.unintroducedConcepts,nextCheckAtMs:available.nextCheckAtMs}};
}
