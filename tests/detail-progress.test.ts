import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { makeStudyCatalog, planNextQuestion, submitAnswer, projectStudy, describeStudyProgress,
  describeDetailedStudyProgress, DAY_MS, KNOWLEDGE_CHECK_SETTINGS } from "../core/study/index.ts";
import type { ReviewEvent } from "../core/study/types.ts";
const pack=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(pack,{mode:"fixture"});
const t0=Date.UTC(2026,0,1,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
function answer(events:readonly ReviewEvent[],t:number,control=false,correct=true,delay=0){
  const plan=planNextQuestion(cat,events,{sessionId:control?"control":"practice",nowMs:t,logicalStudyDay:day(t),
    ...(control?{settings:KNOWLEDGE_CHECK_SETTINGS}:{})});
  if(plan.kind!=="question")throw Error("Expected question");
  const q=cat.questions.get(plan.presentation.questionId)!;
  return submitAnswer(cat,events,{eventId:"e"+(events.length+1),presentation:plan.presentation,
    selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,
    answeredAtMs:t+delay,logicalStudyDay:day(t+delay)});
}
const detail=(events:readonly ReviewEvent[],now=t0)=>describeDetailedStudyProgress(cat,projectStudy(cat,events),events,now,day(now));
const row=(events:readonly ReviewEvent[],id:string,now=t0)=>detail(events,now).concepts.find(c=>c.conceptId===id)!;

test("empty ledger represents every concept as new, with denominators and no fabricated evidence",()=>{
  const d=detail([]);
  assert.equal(d.concepts.length,cat.concepts.size);
  assert.equal(d.todayAnswers,0);
  for(const c of d.concepts){
    assert.equal(c.classification,"new");assert.equal(c.questionCount,2);assert.equal(c.answeredVariants,0);
    assert.equal(c.control.state,"unintroduced");assert.equal(c.control.unansweredVariants,2);
    assert.equal(c.dueQuestions,0);assert.equal(c.lastAnsweredAtMs,null);assert.equal(c.nextReviewAtMs,null);
    assert.deepEqual(c.delayedFirstAnswers,{attempted:0,correct:0,latest:null});
  }
});
test("practice, due time, day count and control boundary are separate",()=>{
  const a=answer([],t0),id=a.event.conceptId,h=a.events,c=row(h,id,t0);
  assert.equal(c.classification,"learning");assert.equal(c.attempts,1);
  assert.equal(c.answeredVariants,1);assert.equal(c.evidenceQuestions,1);assert.equal(c.evidenceDays,1);
  assert.equal(c.control.state,"waiting");assert.equal(c.control.earliestAtMs,t0+DAY_MS);
  assert.equal(detail(h).todayAnswers,1);
  const early=row(h,id,t0+DAY_MS-1);assert.equal(early.control.state,"waiting");
  const ready=row(h,id,t0+DAY_MS);assert.equal(ready.control.state,"ready");
  assert.ok(ready.dueQuestions>0);
  assert.equal(detail(h,t0+DAY_MS).todayAnswers,0);
});
test("two distinct delayed correct observations give bank mastery; due repetition never downgrades it by itself",()=>{
  const a=answer([],t0),b=answer(a.events,t0+DAY_MS,true),id=a.event.conceptId;
  assert.equal(b.event.conceptId,id);assert.notEqual(b.event.questionId,a.event.questionId);
  const c=row(b.events,id,t0+DAY_MS);
  assert.equal(c.classification,"mastered");assert.equal(c.evidenceQuestions,2);assert.equal(c.evidenceDays,2);
  assert.equal(c.control.state,"exhausted");assert.equal(c.answeredVariants,2);
  assert.deepEqual(c.delayedFirstAnswers,{attempted:1,correct:1,latest:{answeredAtMs:t0+DAY_MS,correct:true}});
  const later=row(b.events,id,t0+30*DAY_MS);
  assert.equal(later.classification,"mastered");assert.equal(later.dueQuestions,2);
  assert.equal(detail(b.events,t0+DAY_MS).todayAnswers,1);
});
test("wrong delayed first answer records an observation but clears current evidence",()=>{
  const a=answer([],t0),b=answer(a.events,t0+DAY_MS,true,false),c=row(b.events,a.event.conceptId,t0+DAY_MS);
  assert.equal(c.classification,"needs-practice");assert.equal(c.currentErrors,1);assert.equal(c.evidenceQuestions,0);
  assert.deepEqual(c.delayedFirstAnswers,{attempted:1,correct:0,latest:{answeredAtMs:t0+DAY_MS,correct:false}});
  assert.equal(c.control.state,"exhausted");
});
test("detail reconciles against aggregate projection with no question text or event IDs",()=>{
  let h:readonly ReviewEvent[]=[];
  for(let i=0;i<60;i++)h=answer(h,t0+i*11*60_000,false,i%4!==0).events;
  const now=t0+2*DAY_MS,p=projectStudy(cat,h),d=detail(h,now),s=describeStudyProgress(cat,p,now,day(now));
  assert.deepEqual(d.summary,s);
  const sum=(f:(c:typeof d.concepts[number])=>number)=>d.concepts.reduce((a,c)=>a+f(c),0);
  assert.equal(sum(c=>c.attempts),s.totalAnswers);assert.equal(sum(c=>c.dueQuestions),s.dueQuestions);
  assert.equal(sum(c=>c.delayedFirstAnswers.attempted),s.delayedFirstAnswers.attempted);
  assert.equal(sum(c=>c.delayedFirstAnswers.correct),s.delayedFirstAnswers.correct);
  assert.equal(sum(c=>Number(c.control.state==="ready")),s.control.readyConcepts);
  assert.equal(sum(c=>Number(c.control.state==="waiting")),s.control.waitingConcepts);
  assert.equal(sum(c=>Number(c.control.state==="unintroduced")),s.control.unintroducedConcepts);
  assert.equal(d.concepts.filter(c=>c.classification==="mastered").length,s.bankStatus.establishedInBank);
  assert.equal(d.concepts.filter(c=>c.classification==="needs-practice").length,s.bankStatus.needsPractice);
  assert.ok(!JSON.stringify(d).includes("selectedOptionId"));
  assert.ok(!JSON.stringify(d).includes("eventId"));
  assert.ok(!JSON.stringify(d).includes("questionId"));
  assert.ok(Object.isFrozen(d.concepts[0]));
  assert.throws(()=>detail(h,t0),{code:"clock-rollback"});
});
