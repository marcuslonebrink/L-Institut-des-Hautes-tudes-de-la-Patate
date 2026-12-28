import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { makeStudyCatalog,planNextQuestion,submitAnswer,projectStudy,describeStudyProgress,DAY_MS,KNOWLEDGE_CHECK_SETTINGS } from "../core/study/index.ts";
import type { ReviewEvent } from "../core/study/types.ts";
const pack=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(pack,{mode:"fixture"}),start=Date.UTC(2026,0,1,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
const plan=(h:readonly ReviewEvent[],t:number,control=false)=>planNextQuestion(cat,h,{sessionId:control?"control":"practice",nowMs:t,logicalStudyDay:day(t),...(control?{settings:KNOWLEDGE_CHECK_SETTINGS}:{})});
function reply(h:readonly ReviewEvent[],t:number,control=false,right=true,delay=0){
  const p=plan(h,t,control);if(p.kind!=="question")throw Error(JSON.stringify(p));
  const q=cat.questions.get(p.presentation.questionId)!;
  return submitAnswer(cat,h,{eventId:"e"+(h.length+1),presentation:p.presentation,selectedOptionId:right?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:t+delay,logicalStudyDay:day(t+delay)});
}
const progress=(h:readonly ReviewEvent[],t:number)=>describeStudyProgress(cat,projectStudy(cat,h),t,day(t));
test("control unavailable on empty ledger and within 24h, then only unanswered variant",()=>{
  assert.equal(plan([],start,true).kind,"stop");
  const a=reply([],start),h=a.events;
  const early=plan(h,start+DAY_MS-1,true);assert.equal(early.kind,"stop");
  if(early.kind!=="stop")throw Error("expected stop");
  assert.equal(early.reason,"no-control-questions");assert.equal(progress(h,start+1).control.nextCheckAtMs,start+DAY_MS);
  const p=plan(h,start+DAY_MS,true);if(p.kind!=="question")throw Error("expected check");
  assert.equal(p.presentation.reason,"knowledge-check");assert.notEqual(p.presentation.questionId,a.event.questionId);
  assert.equal(p.presentation.conceptId,a.event.conceptId);
  const b=reply(h,start+DAY_MS,true);
  assert.deepEqual(progress(b.events,start+DAY_MS).delayedFirstAnswers,{attempted:1,correct:1});
  assert.equal(plan(b.events,start+DAY_MS,true).kind,"stop");
});
test("waiting on an offered practice variant does not turn it into delayed evidence",()=>{
  const a=reply([],start,false,false),b=reply(a.events,start+11*60_000,false,true,DAY_MS);
  assert.equal(b.event.conceptId,a.event.conceptId);assert.notEqual(b.event.questionId,a.event.questionId);
  assert.deepEqual(progress(b.events,b.event.answeredAtMs).delayedFirstAnswers,{attempted:0,correct:0});
});
test("intensive free practice remains unlimited; exhausted bank reports no fresh controls",()=>{
  let h:readonly ReviewEvent[]=[];
  for(let i=0;i<120;i++)h=reply(h,start+i*11*60_000).events;
  const result=progress(h,start+2*DAY_MS);
  assert.equal(result.totalAnswers,120);assert.equal(result.control.unansweredVariants,0);assert.equal(result.control.readyConcepts,0);
  assert.deepEqual(result.delayedFirstAnswers,{attempted:0,correct:0});
  assert.equal(plan(h,start+2*DAY_MS,true).kind,"stop");assert.equal(plan(h,start+2*DAY_MS).kind,"question");
});
