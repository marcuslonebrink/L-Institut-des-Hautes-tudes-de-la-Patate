import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { ContentPack } from "../core/content/types.ts";
import { validateContentPack } from "../core/content/validator.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { planNextQuestion, submitAnswer, DEFAULT_STUDY_SETTINGS } from "../core/study/session.ts";
import { projectStudy } from "../core/study/ledger.ts";
import { DAY_MS } from "../core/study/clock.ts";
import type { ReviewEvent } from "../core/study/types.ts";

const directory=new URL("../content/packs/gastronomy-core/",import.meta.url);
const pack:ContentPack=JSON.parse(await readFile(new URL("pack.json",directory),"utf8"));
const readAsset=async(path:string)=>readFile(new URL(path,directory));
const catalog=await makeStudyCatalog(pack,{mode:"release",readAsset});
const start=Date.UTC(2026,11,28,12);
const day=(ms:number)=>new Date(ms).toISOString().slice(0,10);

test("pilot is actual learning content, release gate and both image hashes pass",async()=>{
  const validation=await validateContentPack(pack,{mode:"release",readAsset});
  assert.equal(validation.ok,true);
  assert.deepEqual(validation.diagnostics,[]);
  assert.equal(pack.purpose,"learning");
  assert.equal(pack.concepts.length,20);
  assert.equal(pack.questions.length,62);
  assert.equal(pack.sources.length,19);
  assert.equal(pack.assets.length,2);
  for(const c of pack.concepts){
    const qs=pack.questions.filter(q=>q.conceptId===c.conceptId);
    assert.ok(qs.length>=3, c.conceptId);
    assert.ok(new Set(qs.map(q=>q.variantKind)).size>=3,c.conceptId);
    assert.ok(qs.some(q=>q.variantKind==="definition"));
    assert.ok(qs.some(q=>!q.assetId));
    for(const q of qs)assert.ok(q.sourceIds.every(id=>c.sourceIds.includes(id)),q.questionId);
  }
  assert.equal(pack.questions.filter(q=>q.variantKind==="visual-identification").length,2);
});
test("pilot may not activate if a picture is missing or altered",async()=>{
  const missing=await validateContentPack(pack,{mode:"release",readAsset:async()=>null});
  assert.equal(missing.ok,false);
  assert.ok(missing.diagnostics.some(d=>d.code==="asset.missingFile"));
  const broken=await validateContentPack(pack,{mode:"release",readAsset:async(path)=>{
    const x=await readAsset(path);x[x.length-1]^=1;return x;
  }});
  assert.equal(broken.ok,false);
  assert.ok(broken.diagnostics.some(d=>d.code==="asset.hash"));
});
test("kötta: 120 consecutive pilot answers, all variants, no quotas or same-day mastery",()=>{
  assert.deepEqual(DEFAULT_STUDY_SETTINGS,{questionLimit:null,newConceptLimit:null,continuePractice:true});
  let h:readonly ReviewEvent[]=[];
  const seen=new Set<string>(),concepts=new Set<string>(),reasons=new Set<string>();
  for(let i=0;i<120;i++){
    const t=start+i*1000;
    const plan=planNextQuestion(catalog,h,{sessionId:"pilot-intensive",nowMs:t,logicalStudyDay:day(t)});
    assert.equal(plan.kind,"question",JSON.stringify(plan));
    if(plan.kind!=="question")throw Error("unexpected stop");
    assert.equal(plan.stats.remaining,null);
    assert.equal(plan.stats.answered,i);
    assert.equal(plan.stats.newConceptsPaused,false);
    const p=plan.presentation,q=catalog.questions.get(p.questionId)!;
    assert.ok(h.slice(-2).every(e=>e.conceptId!==p.conceptId),"no immediate concept loop");
    if(i<20)assert.equal(p.reason,"new-concept");
    else if(i<62)assert.equal(p.reason,"extra-variant");
    else assert.equal(p.reason,"extra-practice");
    const result=submitAnswer(catalog,h,{presentation:p,eventId:"pilot-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
    if(p.reason==="extra-practice"){
      assert.equal(result.event.nextSchedule.dueAtMs,result.event.previousSchedule?.dueAtMs);
      assert.equal(result.event.nextSchedule.level,result.event.previousSchedule?.level);
    }
    assert.equal(result.feedback?.correct,true);
    assert.ok(result.feedback?.rationale);
    h=result.events;seen.add(p.questionId);concepts.add(p.conceptId);reasons.add(p.reason);
  }
  assert.equal(seen.size,62);assert.equal(concepts.size,20);
  assert.deepEqual([...reasons],["new-concept","extra-variant","extra-practice"]);
  const projection=projectStudy(catalog,h);
  assert.ok(Object.values(projection.concepts).every(c=>c.classification==="learning"&&c.evidence.length===1));
  assert.equal(projection.eventCount,120);
  // Exiting leaves only accepted answers; the same ledger can start a new session.
  const resume=planNextQuestion(catalog,h,{sessionId:"pilot-resume",nowMs:start+120000,logicalStudyDay:day(start)});
  assert.equal(resume.kind,"question");assert.equal(resume.stats.answered,0);
  assert.equal(resume.stats.remaining,null);
  const tomorrow=planNextQuestion(catalog,h,{sessionId:"pilot-tomorrow",nowMs:start+2*DAY_MS,logicalStudyDay:day(start+2*DAY_MS)});
  assert.equal(tomorrow.kind,"question");
  if(tomorrow.kind==="question")assert.equal(tomorrow.presentation.reason,"due");
});

test("pilot option order and response length screening remain balanced", () => {
  // Diagnostic guard for this pilot, not a validated psychometric cutoff.
  // An item may legitimately need a long answer; avoid a systematic cue.
  let longest=0,shortest=0;
  const positions=[0,0,0,0];
  for(const q of pack.questions){
    assert.equal(q.shuffleAllowed,true);
    const i=q.options.findIndex(o=>o.optionId===q.correctOptionId);
    positions[i]++;
    const lengths=q.options.map(o=>[...o.text].length);
    const rest=lengths.filter((_,k)=>k!==i);
    longest+=Number(lengths[i]>Math.max(...rest));
    shortest+=Number(lengths[i]<Math.min(...rest));
  }
  assert.ok(longest<=Math.ceil(pack.questions.length*.30), "too many uniquely longest correct options");
  assert.ok(shortest<=Math.ceil(pack.questions.length*.30), "too many uniquely shortest correct options");
  assert.ok(Math.max(...positions)-Math.min(...positions)<=2);
});
