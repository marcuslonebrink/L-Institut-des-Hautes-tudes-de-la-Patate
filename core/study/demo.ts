/** Synthetic console demo, never a production learning session or user record. */
import { readFile } from "node:fs/promises";
import { makeStudyCatalog, planNextQuestion, submitAnswer, DAY_MS, RECOVERY_MS } from "./index.ts";
import type { ReviewEvent } from "./types.ts";
const fixture=JSON.parse(await readFile(new URL("../../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(fixture,{mode:"fixture"});
const start=Date.UTC(2026,0,1,12),rows:object[]=[];
let events:readonly ReviewEvent[]=[];
for(const [i,t,correct] of [
  [1,start,true],[2,start+DAY_MS,true],[3,start+DAY_MS+RECOVERY_MS,false],[4,start+DAY_MS+2*RECOVERY_MS,true]
] as const){
  const day=new Date(t).toISOString().slice(0,10),plan=planNextQuestion(cat,events,{sessionId:"synthetic-pass-"+i,nowMs:t,logicalStudyDay:day,settings:{questionLimit:10,newConceptLimit:1}});
  if(plan.kind!=="question")throw Error("Demo expected a question");
  const p=plan.presentation,q=cat.questions.get(p.questionId)!;
  const response=submitAnswer(cat,events,{eventId:"synthetic-demo-"+i,presentation:p,selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:t,logicalStudyDay:day});
  events=response.events;
  rows.push({step:i,at:new Date(t).toISOString(),question:p.questionId,reason:p.reason,outcome:correct?"rätt":"fel",conceptStatus:response.projection.concepts[p.conceptId].classification,independentEvidence:response.projection.concepts[p.conceptId].evidence.length,nextQuestionDue:new Date(response.event.nextSchedule.dueAtMs).toISOString()});
}
console.log(JSON.stringify({notice:"Syntetisk demonstration, ej pedagogisk effektstudie.",model:events[0].schedulerVersion,rows},null,2));
