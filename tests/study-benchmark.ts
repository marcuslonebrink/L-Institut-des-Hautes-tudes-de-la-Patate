/** Synthetic full replay microbenchmark; no real user data, no pass/fail latency claim. */
import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { makeStudyCatalog, advanceSchedule, projectStudy, presentationId, DAY_MS, STUDY_MODEL_VERSION } from "../core/study/index.ts";
import type { ReviewEvent, Schedule } from "../core/study/types.ts";
const input=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(input,{mode:"fixture"});
const q=cat.questions.values().next().value!;
const c=cat.concepts.get(q.conceptId)!;
for(const n of [1000,10000]){
  const h:ReviewEvent[]=[];let prior:Schedule|null=null;
  for(let i=0;i<n;i++){
    const t=Date.UTC(2026,0,1,12)+i*DAY_MS,correct=i%11!==0,sessionId="bench-"+i;
    const next=advanceSchedule(prior,correct,t);
    h.push({eventId:"bench-"+i,sequence:i+1,presentationId:presentationId(sessionId,1,i),sessionId,sessionOrdinal:1,packId:cat.packId,contentVersion:cat.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,questionId:q.questionId,questionRevision:q.revision,conceptId:q.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,correct,presentedAtMs:t,answeredAtMs:t,logicalStudyDay:new Date(t).toISOString().slice(0,10),previousSchedule:prior,nextSchedule:next});
    prior=next;
  }
  const times:number[]=[];
  for(let i=0;i<3;i++){const t=performance.now();if(projectStudy(cat,h).eventCount!==n)throw Error("Invalid benchmark history");times.push(performance.now()-t);}
  console.log(JSON.stringify({syntheticEvents:n,replays:times.map(t=>Math.round(t)),medianMs:Math.round([...times].sort((a,b)=>a-b)[1])}));
}
