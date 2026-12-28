/** Synthetic microbenchmark, not physical Android measurements. No real data.
 * Construct valid review events for one fixture question; use the actual API
 * and the simulation's internal streaming path for the same next response.
 * Wall-clock timings are intentionally not part of reproducible simulation JSON. */
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { readFile } from "node:fs/promises";
import { makeStudyCatalog, advanceSchedule, projectStudy, presentationId, DAY_MS, STUDY_MODEL_VERSION, planNextQuestion, submitAnswer, DEFAULT_STUDY_SETTINGS } from "../core/study/index.ts";
import { createStudyReplayCursor } from "../core/study/ledger.ts";
import { eventFromVerifiedOffer, nextWithProjection } from "../core/study/session.ts";
import type { ReviewEvent, Schedule } from "../core/study/types.ts";
const input=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(input,{mode:"fixture"});
const q=cat.questions.values().next().value!,c=cat.concepts.get(q.conceptId)!;
const start=Date.UTC(2026,0,1,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
const med=(v:number[])=>Math.round([...v].sort((a,b)=>a-b)[1]*100)/100;
for(const n of [1000,10000,20000]){
  const h:ReviewEvent[]=[];let prior:Schedule|null=null;
  for(let i=0;i<n;i++){
    const t=start+i*DAY_MS,correct=i%11!==0,sessionId="api-bench-"+i;
    const next=advanceSchedule(prior,correct,t);
    h.push({eventId:"api-bench-"+i,sequence:i+1,presentationId:presentationId(sessionId,1,i),sessionId,sessionOrdinal:1,packId:cat.packId,contentVersion:cat.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,questionId:q.questionId,questionRevision:q.revision,conceptId:c.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,correct,presentedAtMs:t,answeredAtMs:t,logicalStudyDay:day(t),previousSchedule:prior,nextSchedule:next});prior=next;
  }
  const fullReplayMs:number[]=[],planAnswerMs:number[]=[],streamMs:number[]=[];
  const nowMs=start+n*DAY_MS,sessionId="bench-next-"+n;
  for(let i=0;i<3;i++){
    let t=performance.now(),p=projectStudy(cat,h);fullReplayMs.push(performance.now()-t);
    const cursor=createStudyReplayCursor(cat);for(const e of h)cursor.append(e);
    assert.deepEqual(cursor.snapshot(),p);
    t=performance.now();
    const planned=planNextQuestion(cat,h,{sessionId,nowMs,logicalStudyDay:day(nowMs)});
    assert.equal(planned.kind,"question");
    if(planned.kind!=="question")throw Error("unexpected stop");
    const q=cat.questions.get(planned.presentation.questionId)!;
    const answer={eventId:"bench-next"+n,presentation:planned.presentation,selectedOptionId:q.correctOptionId,answeredAtMs:nowMs,logicalStudyDay:day(nowMs)};
    const normal=submitAnswer(cat,h,answer);
    planAnswerMs.push(performance.now()-t);
    // Cursor already initialized. Not measured: database commit, UI, full
    // startup replay or persisted cache validation.
    t=performance.now();
    p=cursor.snapshot();
    const fast=nextWithProjection(cat,h,p,sessionId,nowMs,day(nowMs),DEFAULT_STUDY_SETTINGS);
    if(fast.kind!=="question")throw Error("unexpected streaming stop");
    const event=eventFromVerifiedOffer(cat,p,{...answer,presentation:fast.presentation});
    cursor.append(event);
    const result=cursor.snapshot();streamMs.push(performance.now()-t);
    assert.deepEqual(fast,planned);assert.deepEqual(event,normal.event);assert.deepEqual(result,normal.projection);
  }
  console.log(JSON.stringify({syntheticEvents:n,trials:3,fullReplayMedianMs:med(fullReplayMs),publicPlanAndAnswerMedianMs:med(planAnswerMs),initializedCursorPlanAndAppendMedianMs:med(streamMs)}));
}
