import test from "node:test";
import assert from "node:assert/strict";
import { createStudyReplayCursor, projectStudy } from "../core/study/ledger.ts";
import { planNextQuestion, submitAnswer } from "../core/study/session.ts";
import { DAY_MS } from "../core/study/clock.ts";
import type { ReviewEvent } from "../core/study/types.ts";
import { pilotCatalog, largeFixtureCatalog, simulate, makeRandom } from "./simulation/simulator.ts";
import { profiles } from "./simulation/profiles.ts";

const cat=await pilotCatalog();
const start=Date.UTC(2026,0,1,12);
const day=(t:number)=>new Date(t).toISOString().slice(0,10);
test("streaming replay matches ordinary full replay and owns isolated snapshots",()=>{
  const cursor=createStudyReplayCursor(cat);
  let h:readonly ReviewEvent[]=[];
  for(let i=0;i<60;i++){
    const t=start+Math.floor(i/10)*DAY_MS+(i%10)*25000,sessionId="cursor-"+Math.floor(i/10);
    const plan=planNextQuestion(cat,h,{sessionId,nowMs:t,logicalStudyDay:day(t)});
    assert.equal(plan.kind,"question");
    if(plan.kind!=="question")throw Error("unexpected stop");
    const q=cat.questions.get(plan.presentation.questionId)!;
    const r=submitAnswer(cat,h,{presentation:plan.presentation,eventId:"cursor-e-"+i,selectedOptionId:i%7?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:t,logicalStudyDay:day(t)});
    if(i===17){
      const before=cursor.snapshot(),bad=structuredClone(r.event);
      bad.nextSchedule.dueAtMs+=1;
      assert.throws(()=>cursor.append(bad),/kan inte reproduceras/);
      assert.deepEqual(cursor.snapshot(),before,"rejected event must not advance cursor state");
    }
    const e=structuredClone(r.event);cursor.append(e);h=r.events;
    assert.deepEqual(cursor.snapshot(),r.projection);
    // Mutating supplied event and detached snapshot must not poison future state.
    e.nextSchedule.dueAtMs=0;
    const detached=cursor.snapshot();
    detached.questions[q.questionId].schedule!.dueAtMs=0;
    detached.concepts[q.conceptId].evidence.length=0;
    assert.deepEqual(cursor.snapshot(),projectStudy(cat,h));
  }
  assert.equal(cursor.snapshot().eventCount,60);
});
test("synthetic run reproducible, no same-day mastery and full API cross-check",()=>{
  const profile={...profiles.find(p=>p.id==="perfect-intensive")!,days:3,budget:()=>80};
  const a=simulate(cat,profile),b=simulate(cat,profile);
  assert.deepEqual(a,b);
  assert.equal(a.outcome.answers,240);
  assert.equal(a.daily[0][6],0);
  assert.equal(a.outcome.endSeenQuestions,62);
  assert.ok(a.outcome.crossChecks>=2);
  assert.equal(a.outcome.seen.correct,a.outcome.seen.n);
});
test("synthetic fixture larger bank is explicitly not release material",async()=>{
  const fixture=await largeFixtureCatalog(12);
  assert.equal(fixture.mode,"fixture");assert.equal(fixture.concepts.size,12);assert.equal(fixture.questions.size,36);
  const a=makeRandom(123),b=makeRandom(123);
  for(let i=0;i<30;i++)assert.equal(a(),b());
  assert.throws(()=>makeRandom(0));
});

test("100 rapid incorrect answers do not trap the free study flow in three concepts",()=>{
  // This burst is completed within the first ten minutes, avoiding genuine
  // capacity saturation by due items. The old selector failed this test.
  const profile={...profiles.find(p=>p.id==="always-wrong")!,days:1,secondsPerAnswer:5,budget:()=>100};
  const r=simulate(cat,profile);
  assert.equal(r.outcome.answers,100);
  assert.equal(r.outcome.endStudiedConcepts,20);
  assert.equal(r.outcome.endMastered,0);
  assert.equal(r.outcome.recoveryBypass,0);
  assert.equal(r.outcome.firstAllConceptsDay,1);
});
