import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { ContentPack } from "../core/content/types.ts";
import { validateContentPack } from "../core/content/validator.ts";
import { validatePackTransition } from "../core/content/transition.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { planNextQuestion, submitAnswer, DEFAULT_STUDY_SETTINGS } from "../core/study/session.ts";
import { assertAdditiveExpansion } from "../core/study/expansion.ts";
import { projectStudy } from "../core/study/ledger.ts";
import type { ReviewEvent } from "../core/study/types.ts";

const directory=(v:string)=>new URL(`../content/candidates/gastronomy-core-${v}/`,import.meta.url);
const load=async(v:string):Promise<ContentPack>=>JSON.parse(await readFile(new URL("pack.json",directory(v)),"utf8"));
const readAsset=(v:string,path:string)=>readFile(new URL(path,directory(v)));
const old=await load("0.5.0"), pack=await load("0.5.1"), active=await load("0.3.0");
const catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:path=>readAsset("0.5.1",path)});
const activeCatalog=await makeStudyCatalog(active,{mode:"release",readAsset:path=>readAsset("0.3.0",path)});
const audit=JSON.parse(await readFile(new URL("../docs/EDITORIAL-AUDIT-5F1.json",import.meta.url),"utf8"));
const start=Date.UTC(2026,11,30,12);
const day=(ms:number)=>new Date(ms).toISOString().slice(0,10);

test("5F.1 is a release-valid, non-activated revision of all 554 questions",async()=>{
  const checked=await validateContentPack(pack,{mode:"release",readAsset:path=>readAsset("0.5.1",path)});
  assert.equal(checked.ok,true);assert.deepEqual(checked.diagnostics,[]);
  assert.deepEqual(validatePackTransition(old,pack),{ok:true,diagnostics:[]});
  assert.deepEqual(validatePackTransition(active,pack),{ok:true,diagnostics:[]});
  assert.throws(()=>assertAdditiveExpansion(active,pack),{code:"invalid-expansion"});
  assert.equal(pack.questions.length,554);
  assert.equal(pack.concepts.length,124);
  assert.equal(pack.assets.length,66);
  assert.equal(pack.sources.length,164);
  for(const key of ["topics","concepts","assets","retiredIds"] as const)assert.deepEqual(pack[key],old[key]);
  assert.deepEqual(pack.sources.slice(0,old.sources.length),old.sources);
  assert.equal(pack.contentVersion,"0.5.1");
  for(const a of pack.assets)assert.deepEqual(await readAsset("0.5.1",a.path),await readAsset("0.5.0",a.path));
  assert.deepEqual(await readAsset("0.5.1","photo-credits.json"),await readAsset("0.5.0","photo-credits.json"));
  assert.equal(audit.questions.length,554);
  const rows=new Map<string,{decision:string;fields:string[];previousRevision:number;revision:number}>(audit.questions.map((r:{questionId:string})=>[r.questionId,r]));
  assert.equal(rows.size,554);
  let revised=0,retained=0,changedActive=0;
  let correctLen=0,otherLen=0;const keys=new Set<string>();
  for(const [i,q] of pack.questions.entries()){
    const pre=old.questions[i];
    assert.equal(q.questionId,pre.questionId);
    assert.deepEqual(q.options.map(o=>o.optionId),pre.options.map(o=>o.optionId));
    const key=q.prompt+"|"+(q.assetId??"");assert.ok(!keys.has(key),key);keys.add(key);
    const row=rows.get(q.questionId)!;
    const fields=(["prompt","options","rationale","sourceIds"] as const).filter(k=>JSON.stringify(q[k])!==JSON.stringify(pre[k]));
    assert.deepEqual(row.fields,fields);
    assert.equal(row.previousRevision,pre.revision);
    assert.equal(row.revision,q.revision);
    // All non-editorial fields, especially the answer key and knowledge identity, are invariant.
    assert.deepEqual({...q,prompt:pre.prompt,options:pre.options,rationale:pre.rationale,sourceIds:pre.sourceIds,revision:pre.revision,reviewedOn:pre.reviewedOn},pre);
    assert.deepEqual(q.sourceIds.slice(0,pre.sourceIds.length),pre.sourceIds);
    if(fields.length){revised++;assert.equal(row.decision,"revised");assert.equal(q.revision,pre.revision+1);assert.equal(q.reviewedOn,"2026-12-30");if(activeCatalog.questions.has(q.questionId))changedActive++;}
    else{retained++;assert.equal(row.decision,"retained");assert.deepEqual(q,pre);}
    correctLen+=q.options.find(o=>o.optionId===q.correctOptionId)!.text.length;
    otherLen+=q.options.filter(o=>o.optionId!==q.correctOptionId).reduce((a,o)=>a+o.text.length,0)/3;
  }
  assert.deepEqual([revised,retained,changedActive],[540,14,322]);
  assert.ok(Math.abs(correctLen/otherLen-1)<.05);
});

test("5F.1 feedback teaches the translation as well as the culinary meaning",()=>{
  for(const [concept,words] of [["beurre-blanc","vitt smör"],["beurre-noisette","hasselnötssmör"],["beurre-manie","knådat smör"],["veloute","sammetslen"],["daikon","stor rot"],["aquafaba","aqua"],["creme-anglaise","engelsk kräm"],["pate-sablee","sand"]]){
    assert.ok(pack.questions.some(q=>q.conceptId==="concept."+concept&&q.rationale.includes(words)),concept);
  }
  assert.deepEqual(DEFAULT_STUDY_SETTINGS,{questionLimit:null,newConceptLimit:null,continuePractice:true});
});

test("5F.1 existing engine conservatively schedules revised questions; historical records remain exact",()=>{
  let history:readonly ReviewEvent[]=[];
  for(let i=0;i<330;i++){
    const t=start+i*1000;
    const result=planNextQuestion(activeCatalog,history,{sessionId:"old-synthetic",nowMs:t,logicalStudyDay:day(t)});
    if(result.kind!=="question")throw Error("unexpected stop");
    const q=activeCatalog.questions.get(result.presentation.questionId)!;
    history=submitAnswer(activeCatalog,history,{presentation:result.presentation,eventId:"editorial-old-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)}).events;
  }
  assert.equal(new Set(history.map(e=>e.questionId)).size,330);
  const before=structuredClone(history);
  const current=projectStudy(catalog,history);
  assert.deepEqual(history,before);
  assert.equal(current.eventCount,330);
  assert.equal(Object.values(current.questions).filter(q=>q.status==="revision-review").length,322);
  assert.equal(Object.values(current.questions).filter(q=>q.status==="scheduled").length,8);
  assert.equal(Object.values(current.questions).filter(q=>q.status==="unseen").length,224);
  const t=start+331000, next=planNextQuestion(catalog,history,{sessionId:"new-synthetic",nowMs:t,logicalStudyDay:day(t)});
  if(next.kind!=="question")throw Error("unexpected stop");
  const q=catalog.questions.get(next.presentation.questionId)!;
  const submitted=submitAnswer(catalog,history,{presentation:next.presentation,eventId:"editorial-new",selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
  assert.equal(submitted.feedback?.rationale,q.rationale);
  assert.deepEqual(submitted.events.slice(0,330),before);
  // This is an in-memory replay only, explicitly NOT an authorized migration.
});
