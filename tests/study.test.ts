import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { ContentPack } from "../core/content/types.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { DAY_MS, MINUTE_MS } from "../core/study/clock.ts";
import { projectStudy, presentationId, summarizeStudy } from "../core/study/ledger.ts";
import { advanceSchedule, INTERVAL_DAYS, MAX_LEVEL, RECOVERY_MS } from "../core/study/schedule.ts";
import { planNextQuestion, submitAnswer } from "../core/study/session.ts";
import { STUDY_MODEL_VERSION, StudyError } from "../core/study/types.ts";
import type { Catalog, Presentation, ReviewEvent, StudySettings } from "../core/study/types.ts";

const fixture:ContentPack=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const clone=()=>structuredClone(fixture);
const catalog=await makeStudyCatalog(fixture,{mode:"fixture"});
const A=Date.UTC(2026,0,1,12),DAY=DAY_MS,MIN=MINUTE_MS;
const ad="concept.fixture-a",bd="concept.fixture-b",a1="question.fixture-a-1",a2="question.fixture-a-2",b1="question.fixture-b-1",b2="question.fixture-b-2";
const day=(ms:number)=>new Date(ms).toISOString().slice(0,10);
const settings:StudySettings={questionLimit:10,newConceptLimit:1};
const getPlan=(cat:Catalog,h:readonly ReviewEvent[],ms:number,sessionId="s1",s:StudySettings=settings,logicalStudyDay=day(ms))=>planNextQuestion(cat,h,{sessionId,nowMs:ms,logicalStudyDay,settings:s});
function offer(cat:Catalog,h:readonly ReviewEvent[],ms:number,sessionId="s1",s:StudySettings=settings):Presentation{
  const p=getPlan(cat,h,ms,sessionId,s);assert.equal(p.kind,"question",JSON.stringify(p));if(p.kind!=="question")throw Error("Expected question");return p.presentation;
}
function reply(cat:Catalog,h:readonly ReviewEvent[],p:Presentation,correct:boolean,answeredAt=p.presentedAtMs,id="e"+(h.length+1),localDay=day(answeredAt)){
  const q=cat.questions.get(p.questionId)!;
  return submitAnswer(cat,h,{eventId:id,presentation:p,selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:answeredAt,logicalStudyDay:localDay});
}
const throwsCode=(fn:()=>unknown,code:string)=>assert.throws(fn,(e:unknown)=>e instanceof StudyError&&e.code===code);
/** Ephemeral synthetic ledger builder. Bypasses selection to test unusual
 * historical review timing, while reproducing valid schedule transitions.
 * Direct app submissions use planNextQuestion + submitAnswer instead. */
function observation(cat:Catalog,h:readonly ReviewEvent[],qId:string,at:number,correct:boolean,sessionId="sim",logicalStudyDay=day(at)):ReviewEvent[]{
  const q=cat.questions.get(qId)!,c=cat.concepts.get(q.conceptId)!;
  const previous=h.filter(e=>e.questionId===qId&&e.questionRevision===q.revision&&e.conceptRevision===c.revision).at(-1)?.nextSchedule??null;
  const ordinal=h.filter(e=>e.sessionId===sessionId).length+1;
  const event:ReviewEvent={eventId:"synthetic"+(h.length+1),sequence:h.length+1,presentationId:presentationId(sessionId,ordinal,h.length),sessionId,sessionOrdinal:ordinal,packId:cat.packId,contentVersion:cat.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,questionId:qId,questionRevision:q.revision,conceptId:q.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,correct,presentedAtMs:at,answeredAtMs:at,logicalStudyDay,previousSchedule:previous,nextSchedule:advanceSchedule(previous,correct,at)};
  return [...h,event];
}
async function largeCatalog(count=8,variants=3){
  const p=clone();p.concepts=[];p.questions=[];
  for(let i=0;i<count;i++){
    const id="concept.generated-"+String(i).padStart(2,"0");
    p.concepts.push({...structuredClone(fixture.concepts[0]),conceptId:id,title:"Synthetic "+i,prerequisiteIds:[]});
    for(let j=0;j<variants;j++)p.questions.push({...structuredClone(fixture.questions[0]),questionId:"question.generated-"+String(i).padStart(2,"0")+"-"+j,conceptId:id,prompt:"Synthetic "+i+" / "+j,variantKind:j===0?"definition":j===1?"application":"mechanism"});
  }
  return makeStudyCatalog(p,{mode:"fixture"});
}

test("catalog refuses fixture by default; fixture must be explicit",async()=>{
  await assert.rejects(makeStudyCatalog(fixture),(e:unknown)=>e instanceof StudyError&&e.code==="invalid-catalog");
  assert.equal(catalog.mode,"fixture");assert.equal(catalog.questions.size,4);
});
test("catalog uses isolated content and freezes question data",async()=>{
  const p=clone(),cat=await makeStudyCatalog(p,{mode:"fixture"});p.questions[0].prompt="changed";
  assert.notEqual(cat.questions.get(a1)!.prompt,"changed");assert.ok(Object.isFrozen(cat.questions.get(a1)!.options));
});
test("first correct and incorrect schedules",()=>{
  const c=advanceSchedule(null,true,A),f=advanceSchedule(null,false,A);
  assert.deepEqual([c.phase,c.level,c.dueAtMs,c.reviewCount],["learning",1,A+DAY,1]);
  assert.deepEqual([f.phase,f.level,f.dueAtMs,f.incorrectCount],["learning",0,A+RECOVERY_MS,1]);
});
test("all scheduled interval levels grow and cap at 180 real days",()=>{
  let t=A,s=advanceSchedule(null,true,t);
  assert.equal(s.intervalMs,DAY);
  for(const days of INTERVAL_DAYS.slice(1)){t=s.dueAtMs;s=advanceSchedule(s,true,t);assert.equal(s.intervalMs,days*DAY);assert.ok(s.dueAtMs>t);}
  t=s.dueAtMs;s=advanceSchedule(s,true,t);assert.equal(s.level,MAX_LEVEL);assert.equal(s.intervalMs,180*DAY);
});
test("late review still promotes only one level, from actual answer time",()=>{
  const s=advanceSchedule(null,true,A),late=A+100*DAY,next=advanceSchedule(s,true,late);
  assert.equal(next.level,2);assert.equal(next.dueAtMs,late+3*DAY);
});
test("early correct does not move scheduled due time",()=>{
  const s=advanceSchedule(null,true,A),n=advanceSchedule(s,true,A+MIN);
  assert.equal(n.dueAtMs,s.dueAtMs);assert.equal(n.level,s.level);assert.equal(n.reviewCount,2);
});
test("near-due early exposure cannot create promotion",()=>{
  const s=advanceSchedule(null,true,A),early=advanceSchedule(s,true,A+DAY-MIN),due=advanceSchedule(early,true,A+DAY);
  assert.equal(due.level,1);assert.equal(due.dueAtMs,A+2*DAY);
});
test("lapse after review forces 10-minute relearning and one-day confirmation",()=>{
  const s=advanceSchedule(advanceSchedule(null,true,A),true,A+DAY),wrong=advanceSchedule(s,false,A+2*DAY);
  assert.equal(wrong.phase,"relearning");assert.equal(wrong.level,0);assert.equal(wrong.lapses,1);
  const tooEarly=advanceSchedule(wrong,true,wrong.lastAnsweredAtMs+MIN);assert.equal(tooEarly.level,0);
  const recovered=advanceSchedule(tooEarly,true,wrong.dueAtMs);assert.equal(recovered.level,1);assert.equal(recovered.intervalMs,DAY);assert.equal(recovered.lapses,1);
});
test("repeated failure never stretches recovery or repeatedly counts same lapse",()=>{
  const s=advanceSchedule(advanceSchedule(null,true,A),true,A+DAY);
  let f=advanceSchedule(s,false,A+4*DAY);f=advanceSchedule(f,false,f.dueAtMs);f=advanceSchedule(f,false,f.dueAtMs);
  assert.equal(f.level,0);assert.equal(f.lapses,1);assert.equal(f.incorrectCount,3);assert.equal(f.intervalMs,RECOVERY_MS);
});
test("invalid schedule and backwards clock are rejected",()=>{
  const s=advanceSchedule(null,true,A);
  throwsCode(()=>advanceSchedule({...s,level:99},true,A),"invalid-schedule");
  throwsCode(()=>advanceSchedule(s,true,A-1),"clock-rollback");
  throwsCode(()=>advanceSchedule(null,true,NaN),"invalid-time");
});
test("initial plan empty history, prerequisites preferred, hides answer and rationale",()=>{
  const p=offer(catalog,[],A);assert.equal(p.questionId,a1);assert.equal(p.reason,"new-concept");assert.equal(p.options.length,4);
  assert.equal("correctOptionId" in p,false);assert.equal("rationale" in p,false);assert.equal(p.sessionOrdinal,1);
});
test("deterministic presentation; correct option follows stable ID after shuffle",()=>{
  const p=offer(catalog,[],A),same=offer(catalog,[],A);
  assert.deepEqual(p,same);assert.equal(new Set(p.options.map(o=>o.optionId)).size,4);
  const r=reply(catalog,[],p,true);assert.equal(r.event.correct,true);assert.equal(r.feedback?.correctOptionId,catalog.questions.get(a1)!.correctOptionId);
});
test("non-shuffling question keeps declared option order",async()=>{
  const p=clone();p.questions[0].shuffleAllowed=false;
  const c=await makeStudyCatalog(p,{mode:"fixture"}),first=offer(c,[],A);
  assert.deepEqual(first.options.map(x=>x.optionId),p.questions[0].options.map(x=>x.optionId));
});
test("correct and incorrect answers both give explanatory feedback; wrong explanation when supplied",async()=>{
  const p=clone();p.questions[0].options.find(o=>o.optionId!==p.questions[0].correctOptionId)!.misconceptionExplanation="Synthetic explanation";
  const c=await makeStudyCatalog(p,{mode:"fixture"}),first=offer(c,[],A);
  const r=reply(c,[],first,false);assert.equal(r.event.correct,false);assert.ok(r.feedback?.rationale);assert.equal(r.feedback?.misconceptionExplanation,"Synthetic explanation");
  assert.equal(r.projection.concepts[ad].classification,"needs-practice");
});
test("new concept cap and no immediate repetition after single correct",()=>{
  const r=reply(catalog,[],offer(catalog,[],A),true);
  const p=getPlan(catalog,r.events,A+MIN);assert.equal(p.kind,"stop");assert.equal(p.stats.newConcepts,1);
  if(p.kind==="stop")assert.ok(p.nextCheckAtMs!>A+MIN);
  assert.equal(r.projection.concepts[ad].classification,"learning");
});
test("different delayed variant selected before repeated question, and mastery earns only after day interval",()=>{
  const one=reply(catalog,[],offer(catalog,[],A),true);
  const p=offer(catalog,one.events,A+DAY,"s2");assert.equal(p.reason,"delayed-variant");assert.equal(p.questionId,a2);
  const two=reply(catalog,one.events,p,true);
  assert.equal(two.projection.concepts[ad].classification,"mastered");
  assert.equal(two.projection.concepts[ad].evidence.length,2);
  // Question 1 is still due; the concept-level transfer did not erase its own schedule.
  assert.ok(two.projection.questions[a1].schedule!.dueAtMs<=A+DAY);
});
test("same session or same day variants do not establish mastery",()=>{
  let h=observation(catalog,[],a1,A,true);h=observation(catalog,h,a2,A+15*MIN,true);
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"learning");
  assert.equal(projectStudy(catalog,h).concepts[ad].evidence.length,1);
});
test("midnight and timezone changes cannot manufacture 24 hours of evidence",()=>{
  const t=Date.UTC(2026,0,1,23,55);let h=observation(catalog,[],a1,t,true,"s","2026-01-01");
  h=observation(catalog,h,a2,t+10*MIN,true,"s2","2026-01-02");
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"learning");
  const t2=t+DAY+10*MIN;h=observation(catalog,h,a2,t2,true,"s3","2026-01-03");
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"mastered");
});
test("repeating same question on different days cannot establish mastery",()=>{
  let h=observation(catalog,[],a1,A,true);h=observation(catalog,h,a1,A+DAY,true);h=observation(catalog,h,a1,A+4*DAY,true);
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"learning");
  assert.equal(projectStudy(catalog,h).concepts[ad].evidence.length,1);
});
test("later error demotes mastered concept; immediate correct does not restore evidence",()=>{
  let h=observation(catalog,[],a1,A,true);h=observation(catalog,h,a2,A+DAY,true);
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"mastered");
  h=observation(catalog,h,a1,A+2*DAY,false);
  let c=projectStudy(catalog,h).concepts[ad];assert.equal(c.classification,"needs-practice");assert.equal(c.evidence.length,0);
  h=observation(catalog,h,a2,A+2*DAY+10*MIN,true);c=projectStudy(catalog,h).concepts[ad];assert.equal(c.classification,"needs-practice");assert.equal(c.evidence.length,0);
  h=observation(catalog,h,a1,A+3*DAY+10*MIN,true);h=observation(catalog,h,a2,A+4*DAY+10*MIN,true);
  c=projectStudy(catalog,h).concepts[ad];assert.equal(c.classification,"mastered");assert.equal(c.currentErrors,1);assert.equal(h.length,6);
});
test("correct response right after an error on another variant never cancels failure",()=>{
  let h=observation(catalog,[],a1,A,false);h=observation(catalog,h,a2,A+DAY-MIN,true);
  const c=projectStudy(catalog,h).concepts[ad];assert.equal(c.evidence.length,0);assert.equal(c.classification,"needs-practice");
});
test("error triggers alternate variant after short gap, only practice evidence",()=>{
  const one=reply(catalog,[],offer(catalog,[],A),false);
  assert.notEqual(getPlan(catalog,one.events,A+MIN).kind,"question");
  const p=offer(catalog,one.events,A+RECOVERY_MS);assert.equal(p.questionId,a2);assert.equal(p.reason,"recovery-variant");
  const two=reply(catalog,one.events,p,true);assert.equal(two.projection.concepts[ad].evidence.length,0);
  assert.equal(two.projection.concepts[ad].classification,"needs-practice");
});
test("two intervening other concepts unlock later recovery without direct repeats",async()=>{
  const c=await largeCatalog(4,2),s={questionLimit:10,newConceptLimit:3};
  let h:readonly ReviewEvent[]=[],p=offer(c,h,A,"s",s);const failedConcept=p.conceptId;
  h=reply(c,h,p,false).events;
  p=offer(c,h,A+MIN,"s",s);assert.notEqual(p.conceptId,failedConcept);h=reply(c,h,p,true).events;
  p=offer(c,h,A+2*MIN,"s",s);assert.notEqual(p.conceptId,failedConcept);h=reply(c,h,p,true).events;
  p=offer(c,h,A+3*MIN,"s",s);assert.equal(p.conceptId,failedConcept);assert.equal(p.reason,"recovery-variant");
});
test("backlog suppresses new concepts and expansion; due reviewed question selected",async()=>{
  const c=await largeCatalog(8,3),ids=[...c.questions.keys()].filter(id=>id.endsWith("-0")).slice(0,5);
  let h:ReviewEvent[]=[];for(const [i,id] of ids.entries())h=observation(c,h,id,A+i*MIN,true,"old");
  const plan=getPlan(c,h,A+10*DAY,"later",{questionLimit:4,newConceptLimit:3});
  assert.equal(plan.kind,"question");assert.equal(plan.stats.dueQuestions,5);assert.equal(plan.stats.newConceptsPaused,true);
  if(plan.kind==="question"){assert.equal(plan.presentation.reason,"due");assert.equal(plan.presentation.questionId,ids[0]);}
});
test("session limit cannot be bypassed by next call",async()=>{
  const c=await largeCatalog(3,2),s={questionLimit:1,newConceptLimit:1};
  const r=reply(c,[],offer(c,[],A,"s",s),true);const p=getPlan(c,r.events,A+DAY,"s",s);
  assert.equal(p.kind,"stop");if(p.kind==="stop")assert.equal(p.reason,"session-limit");
});
test("new concept count distinct; new sessions can deliberately start separate passes",async()=>{
  const c=await largeCatalog(5,2),s={questionLimit:10,newConceptLimit:2};
  let h:readonly ReviewEvent[]=[];h=reply(c,h,offer(c,h,A,"s",s),true).events;h=reply(c,h,offer(c,h,A+MIN,"s",s),true).events;
  const plan=getPlan(c,h,A+2*MIN,"s",s);assert.equal(plan.stats.newConcepts,2);assert.equal(plan.kind,"stop");
  const next=offer(c,h,A+2*MIN,"new",s);assert.ok(!h.some(e=>e.conceptId===next.conceptId));
});
test("missed weeks retain due work and stable historical counts",()=>{
  const h=observation(catalog,[],a1,A,true);
  const p=projectStudy(catalog,h),s=summarizeStudy(catalog,p,A+90*DAY);
  assert.deepEqual(s.dueQuestionIds,[a1]);assert.equal(s.studiedConcepts,1);assert.equal(s.totalEvents,1);
  assert.equal(p.questions[a1].schedule!.dueAtMs,A+DAY);
});
test("invalid settings, logical day and clock rollback rejected",()=>{
  throwsCode(()=>getPlan(catalog,[],A,"s",{questionLimit:0,newConceptLimit:0}),"invalid-settings");
  throwsCode(()=>getPlan(catalog,[],A,"s",settings,"2026-04-01"),"invalid-study-day");
  const h=observation(catalog,[],a1,A,true);throwsCode(()=>getPlan(catalog,h,A-1),"clock-rollback");
});
test("aborted presentation writes nothing and next plan can be rebuilt",()=>{
  const h:ReviewEvent[]=[],p=offer(catalog,h,A);assert.equal(h.length,0);assert.equal(projectStudy(catalog,h).eventCount,0);
  assert.deepEqual(p,offer(catalog,h,A));
});
test("duplicate submission with same event ID and new event ID idempotent",()=>{
  const p=offer(catalog,[],A),r=reply(catalog,[],p,true),duplicate=reply(catalog,r.events,p,true,A+MIN,r.event.eventId);
  assert.equal(duplicate.status,"already-recorded");assert.equal(duplicate.events.length,1);assert.deepEqual(duplicate.projection,r.projection);
  const doubleTap=reply(catalog,r.events,p,true,A+MIN,"e-distinct");assert.equal(doubleTap.status,"already-recorded");assert.equal(doubleTap.events.length,1);
});
test("conflicting answer to already recorded presentation rejected",()=>{
  const p=offer(catalog,[],A),r=reply(catalog,[],p,true);
  throwsCode(()=>reply(catalog,r.events,p,false),"presentation-conflict");
});
test("stale parallel presentation is rejected and no event is lost",()=>{
  const p=offer(catalog,[],A,"s1"),stale=offer(catalog,[],A,"s2"),r=reply(catalog,[],p,true);
  throwsCode(()=>reply(catalog,r.events,stale,true,A+MIN,"e-new"),"stale-presentation");assert.equal(r.events.length,1);
  throwsCode(()=>reply(catalog,r.events,stale,true,A+MIN,r.event.eventId),"event-conflict");
});
test("tampered offer, invalid alternative and answer before offer rejected",()=>{
  const p=offer(catalog,[],A);
  throwsCode(()=>reply(catalog,[],{...p,prompt:"tampered"},true),"invalid-presentation");
  throwsCode(()=>submitAnswer(catalog,[],{eventId:"e1",presentation:p,selectedOptionId:"option.invalid",answeredAtMs:A,logicalStudyDay:day(A)}),"invalid-answer");
  throwsCode(()=>reply(catalog,[],p,true,A-1),"clock-rollback");
});
test("response may cross local midnight; elapsed confirmation still uses real time",()=>{
  const t=Date.UTC(2026,0,1,23,59),p=offer(catalog,[],t),r=reply(catalog,[],p,true,t+2*MIN);
  assert.equal(r.event.logicalStudyDay,"2026-01-02");assert.equal(r.event.nextSchedule.dueAtMs,t+2*MIN+DAY);
});
test("ledger is append-only, replay deterministic, serialized history restores projection",()=>{
  const empty:ReviewEvent[]=[],p=offer(catalog,empty,A),r=reply(catalog,empty,p,true);
  assert.equal(empty.length,0);const two=reply(catalog,r.events,offer(catalog,r.events,A+DAY,"s2"),true);
  assert.equal(r.events.length,1);assert.equal(two.events.length,2);
  assert.deepEqual(projectStudy(catalog,JSON.parse(JSON.stringify(two.events))),two.projection);
  assert.deepEqual(projectStudy(catalog,two.events),projectStudy(catalog,two.events));
});
test("replay rejects duplicated event, missing sequence, unknown IDs, tampered correctness/scheduler",()=>{
  const h=observation(catalog,[],a1,A,true);
  throwsCode(()=>projectStudy(catalog,[...h,h[0]]),"invalid-history");
  const isInvalid=(change:(e:ReviewEvent)=>void,code="invalid-history")=>{const malformed=structuredClone(h);change(malformed[0]);throwsCode(()=>projectStudy(catalog,malformed),code);};
  isInvalid(e=>e.sequence=2);isInvalid(e=>e.questionId="question.unknown");isInvalid(e=>e.correct=false);
  isInvalid(e=>e.nextSchedule.dueAtMs++);isInvalid(e=>e.schedulerVersion="future" as typeof STUDY_MODEL_VERSION,"unsupported-model");
});
test("changing question revision preserves old event but requires new review, not regrading",async()=>{
  let h=observation(catalog,[],a1,A,true);h=observation(catalog,h,a2,A+DAY,true);
  assert.equal(projectStudy(catalog,h).concepts[ad].classification,"mastered");
  const newPack=clone();newPack.contentVersion="0.2.0";newPack.questions[0].revision++;newPack.questions[0].correctOptionId="option.c";
  const newer=await makeStudyCatalog(newPack,{mode:"fixture"}),p=projectStudy(newer,h);
  assert.equal(h[0].correct,true);assert.equal(p.questions[a1].status,"revision-review");assert.equal(p.questions[a1].schedule,null);assert.equal(p.concepts[ad].classification,"needs-practice");
  const next=offer(newer,h,A+2*DAY,"fresh");assert.equal(next.questionId,a1);assert.equal(next.reason,"revision-review");
  const r=reply(newer,h,next,true);assert.equal(r.event.questionRevision,2);assert.equal(r.event.previousSchedule,null);assert.equal(r.events.length,3);
  assert.equal(r.projection.concepts[ad].classification,"mastered");
});
test("concept revision conservatively resets current evidence for all linked questions",async()=>{
  const h=observation(catalog,observation(catalog,[],a1,A,true),a2,A+DAY,true);
  const p=clone();p.contentVersion="0.2.0";p.concepts[0].revision++;const newer=await makeStudyCatalog(p,{mode:"fixture"});
  const state=projectStudy(newer,h);assert.equal(state.concepts[ad].evidence.length,0);assert.equal(state.concepts[ad].classification,"needs-practice");
  assert.equal(state.questions[a1].status,"revision-review");assert.equal(state.questions[a2].status,"revision-review");assert.equal(state.eventCount,2);
});
test("retirement preserves historical observation while excluding removed question",async()=>{
  const h=observation(catalog,[],a1,A,true),p=clone();
  p.contentVersion="0.2.0";p.questions=p.questions.filter(q=>q.questionId!==a1);p.retiredIds.questionIds.push(a1);
  const newer=await makeStudyCatalog(p,{mode:"fixture"}),state=projectStudy(newer,h);
  assert.equal(state.questions[a1],undefined);assert.equal(state.eventCount,1);assert.equal(state.concepts[ad].totalAttempts,1);assert.equal(state.concepts[ad].classification,"needs-practice");
  assert.notEqual(offer(newer,h,A+DAY,"s2").questionId,a1);
});
test("stale offer after content update rejected; recorded retry preserved without new feedback",async()=>{
  const old=offer(catalog,[],A),r=reply(catalog,[],old,true);
  const p=clone();p.contentVersion="0.2.0";p.questions[0].revision++;const newer=await makeStudyCatalog(p,{mode:"fixture"});
  throwsCode(()=>reply(newer,[],old,true),"stale-presentation");
  const retry=submitAnswer(newer,r.events,{eventId:r.event.eventId,presentation:old,selectedOptionId:r.event.selectedOptionId,answeredAtMs:A,logicalStudyDay:day(A)});
  assert.equal(retry.status,"already-recorded");assert.equal(retry.feedback,undefined);assert.equal(retry.events.length,1);
});
test("replay protects content version and revision from future or backwards data",async()=>{
  const h=observation(catalog,[],a1,A,true);
  const bad=structuredClone(h);bad[0].contentVersion="99.0.0";throwsCode(()=>projectStudy(catalog,bad),"invalid-history");
  const newerPack=clone();newerPack.contentVersion="0.2.0";newerPack.questions[0].revision=2;
  const newer=await makeStudyCatalog(newerPack,{mode:"fixture"});
  const v2=observation(newer,h,a1,A+DAY,true);const backwards=observation(catalog,v2,a1,A+2*DAY,true);
  throwsCode(()=>projectStudy(newer,backwards),"invalid-history");
});
test("clock rollback and wrong calendar in persisted log fail explicitly",()=>{
  const h=observation(catalog,observation(catalog,[],a1,A,true),a2,A+DAY,true);
  const bad=structuredClone(h);bad[1].presentedAtMs=A-1;throwsCode(()=>projectStudy(catalog,bad),"clock-rollback");
  const other=structuredClone(h);other[1].logicalStudyDay="2026-02-31";throwsCode(()=>projectStudy(catalog,other),"invalid-study-day");
});
test("invariant sweep for many deterministic synthetic answer sequences",()=>{
  // Fixed small state-space sweep: every 8-answer Boolean sequence.
  for(let mask=0;mask<256;mask++){
    let state:ReturnType<typeof advanceSchedule>|null=null,t=A;
    for(let i=0;i<8;i++){
      const correct=!!(mask&(1<<i));
      if(state)t=i%3===0?state.lastAnsweredAtMs+MIN:state.dueAtMs;
      const prev=state as ReturnType<typeof advanceSchedule>|null;state=advanceSchedule(state,correct,t);
      assert.ok(state.dueAtMs>t);assert.ok(state.intervalMs>=RECOVERY_MS&&state.intervalMs<=180*DAY);
      assert.equal(state.reviewCount,i+1);assert.ok(state.incorrectCount<=state.reviewCount);assert.ok(state.lapses<=state.incorrectCount);
      if(!correct)assert.equal(state.level,0);
      if(prev&&correct&&t<prev.dueAtMs)assert.equal(state.level,prev.level);
    }
  }
});
test("short cooldown is not falsely advertised after early correct when next independent variant is tomorrow",()=>{
  const r=reply(catalog,[],offer(catalog,[],A),true);
  const plan=getPlan(catalog,r.events,A+MIN);
  assert.equal(plan.kind,"stop");
  if(plan.kind==="stop"){assert.equal(plan.reason,"new-concept-limit");assert.equal(plan.nextCheckAtMs,A+DAY);}
});
test("no new concepts allowed means no implicit introduction",()=>{
  const plan=getPlan(catalog,[],A,"s",{questionLimit:10,newConceptLimit:0});
  assert.equal(plan.kind,"stop");if(plan.kind==="stop")assert.equal(plan.reason,"new-concept-limit");
});
test("longer synthetic mixed-profile end-to-end smoke: due work, missed days, caps and replay",async()=>{
  const cat=await largeCatalog(8,3),s={questionLimit:7,newConceptLimit:2};
  let history:readonly ReviewEvent[]=[];
  for(let d=0;d<25;d++){
    if([5,6,7,14,15].includes(d))continue; // missed days
    const base=A+d*DAY;let now=base;
    for(let i=0;i<12;i++){
      const sessionId="synthetic-day-"+d;
      const plan=getPlan(cat,history,now,sessionId,s);
      assert.ok(plan.stats.newConcepts<=s.newConceptLimit);
      if(plan.kind==="stop")break;
      assert.ok(plan.stats.answered<s.questionLimit);
      const old=history.length,correct=(old%7)!==2;
      if(plan.stats.newConceptsPaused)assert.ok(["due","revision-review"].includes(plan.presentation.reason));
      const answer=reply(cat,history,plan.presentation,correct,now);
      assert.equal(answer.events.length,old+1);
      assert.ok(answer.event.nextSchedule.dueAtMs>answer.event.answeredAtMs);
      history=answer.events;
      now+=2*MIN;
    }
  }
  assert.ok(history.length>25,"smoke must exercise sustained study");
  const state=projectStudy(cat,history),summary=summarizeStudy(cat,state,A+26*DAY);
  assert.ok(summary.studiedConcepts>=6,"coverage must not deadlock");
  assert.ok(Object.values(state.concepts).some(c=>c.classification==="mastered"));
  assert.ok(history.some(e=>!e.correct));
  assert.deepEqual(projectStudy(cat,JSON.parse(JSON.stringify(history))),state);
});

test("unlimited two-concept bank respects short spacing and resumes after time",()=>{
  let h:readonly ReviewEvent[]=[];
  const unlimited:StudySettings={questionLimit:null,newConceptLimit:null};
  for(let i=0;i<2;i++){
    const p=offer(catalog,h,A+i*1000,"unlimited",unlimited);
    h=reply(catalog,h,p,true).events;
  }
  const stopped=getPlan(catalog,h,A+2000,"unlimited",unlimited);
  assert.equal(stopped.kind,"stop");
  if(stopped.kind==="stop"){
    assert.equal(stopped.reason,"cooldown");assert.equal(stopped.stats.remaining,null);
    assert.equal(stopped.nextCheckAtMs,A+RECOVERY_MS);
  }
  const p=offer(catalog,h,A+RECOVERY_MS,"unlimited",unlimited);
  assert.equal(p.reason,"extra-variant");
});
test("unlimited may opt out of extra practice and retain no-new cap when desired",()=>{
  const noPractice:StudySettings={questionLimit:null,newConceptLimit:null,continuePractice:false};
  const h=reply(catalog,[],offer(catalog,[],A,"s",noPractice),true).events;
  const h2=reply(catalog,h,offer(catalog,h,A+MIN,"s",noPractice),true).events;
  const p=getPlan(catalog,h2,A+RECOVERY_MS+MIN,"s",noPractice);
  assert.equal(p.kind,"stop");if(p.kind==="stop")assert.equal(p.reason,"nothing-due");
  const noNew=getPlan(catalog,[],A,"s",{questionLimit:null,newConceptLimit:0});
  assert.equal(noNew.kind,"stop");if(noNew.kind==="stop")assert.equal(noNew.reason,"new-concept-limit");
});

test("unlimited extra-practice uses event order for rotation even if timestamps tie",async()=>{
  const cat=await largeCatalog(5,2);
  let h:readonly ReviewEvent[]=[];
  const unlimited:StudySettings={questionLimit:null,newConceptLimit:null};
  const seen=new Set<string>();
  for(let i=0;i<20;i++){
    const p=offer(cat,h,A,"ties",unlimited);
    h=reply(cat,h,p,true).events;
    if(i>=10){assert.equal(p.reason,"extra-practice");seen.add(p.questionId);}
  }
  assert.equal(seen.size,10,"all previously exposed variants rotate, despite time ties");
});
test("unlimited extra-practice wrong response still resets evidence and brings review forward",async()=>{
  const cat=await largeCatalog(3,2);
  const unlimited:StudySettings={questionLimit:null,newConceptLimit:null};
  let h:readonly ReviewEvent[]=[];
  for(let i=0;i<6;i++)h=reply(cat,h,offer(cat,h,A+i*1000,"extra",unlimited),true).events;
  const p=offer(cat,h,A+6000,"extra",unlimited);
  assert.equal(p.reason,"extra-practice");
  const result=reply(cat,h,p,false);
  assert.equal(result.event.nextSchedule.level,0);
  assert.ok(result.event.nextSchedule.dueAtMs<result.event.previousSchedule!.dueAtMs);
  assert.equal(result.projection.concepts[p.conceptId].classification,"needs-practice");
  assert.equal(result.projection.concepts[p.conceptId].evidence.length,0);
});

test("failed early repeat cannot recursively preempt an already-due question with a recovery variant",async()=>{
  const cat=await largeCatalog(4,3);
  const a=[...cat.questions.values()].filter(q=>q.conceptId==="concept.generated-00");
  const other=[...cat.questions.values()].filter(q=>q.questionId.endsWith("-0")&&q.conceptId!=="concept.generated-00");
  let h=observation(cat,[],a[1].questionId,A,true);
  h=observation(cat,h,a[0].questionId,A+MIN,false);
  h=observation(cat,h,a[1].questionId,A+11*MIN,false);
  h=observation(cat,h,other[0].questionId,A+11*MIN+1000,true);
  h=observation(cat,h,other[1].questionId,A+11*MIN+2000,true);
  const p=offer(cat,h,A+11*MIN+3000,"post-early",{questionLimit:null,newConceptLimit:null});
  assert.equal(p.questionId,a[0].questionId,"oldest due should not be displaced by third variant");
  assert.equal(p.reason,"due");
});
