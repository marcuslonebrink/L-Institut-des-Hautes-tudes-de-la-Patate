import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import type { ContentPack } from "../core/content/types.ts";
import { validateContentPack } from "../core/content/validator.ts";
import { validatePackTransition } from "../core/content/transition.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { makeKnowledgeLibrary } from "../core/library/index.ts";
import { DEFAULT_STUDY_SETTINGS, planNextQuestion, submitAnswer } from "../core/study/session.ts";
import { projectStudy } from "../core/study/ledger.ts";
import { assertAdditiveExpansion } from "../core/study/expansion.ts";
import { imageCredit } from "../core/content/image-credits.ts";
import type { ReviewEvent } from "../core/study/types.ts";

const directory=(v:string)=>new URL(`../content/candidates/gastronomy-core-${v}/`,import.meta.url);
const read=(v:string,path:string)=>readFile(new URL(path,directory(v)));
const load=async(v:string):Promise<ContentPack>=>JSON.parse(await read(v,"pack.json").then(b=>b.toString("utf8")));
const old=await load("0.9.7"),pack=await load("0.9.8"),active=await load("0.3.0");
const audit=JSON.parse(await readFile(new URL("../docs/EDITORIAL-AUDIT-5K8.json",import.meta.url),"utf8"));
const inventory=JSON.parse(await readFile(new URL("../docs/EDITORIAL-INVENTORY-5K8.json",import.meta.url),"utf8"));
const catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:path=>read("0.9.8",path)});
const oldCatalog=await makeStudyCatalog(old,{mode:"release",readAsset:path=>read("0.9.7",path)});
const concepts=new Set<string>(audit.reviewConceptIds);
assert.equal(concepts.size,24);
assert.ok(old.concepts.filter(c=>concepts.has(c.conceptId)).every(c=>c.topicIds.includes("topic.baking")));
const oldq=new Map(old.questions.map(q=>[q.questionId,q]));
const oldc=new Map(old.concepts.map(c=>[c.conceptId,c]));
const olda=new Map(old.assets.map(a=>[a.assetId,a]));
const revised=pack.questions.filter(q=>q.revision!==oldq.get(q.questionId)!.revision);
const newAssets=pack.assets.filter(a=>!olda.has(a.assetId));
const changes=(a:object,b:object)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!["revision","reviewedOn","verifiedOn"].includes(k)&&JSON.stringify((a as Record<string,unknown>)[k])!==JSON.stringify((b as Record<string,unknown>)[k])).sort();

test("5K.8 candidate is release-valid; no activation, no identity or tombstone changes",async()=>{
  const checked=await validateContentPack(pack,{mode:"release",readAsset:path=>read("0.9.8",path)});
  assert.equal(checked.ok,true);assert.deepEqual(checked.diagnostics,[]);
  assert.deepEqual(validatePackTransition(old,pack),{ok:true,diagnostics:[]});
  assert.deepEqual(validatePackTransition(active,pack),{ok:true,diagnostics:[]});
  assert.throws(()=>assertAdditiveExpansion(old,pack),{code:"invalid-expansion"});
  assert.throws(()=>assertAdditiveExpansion(active,pack),{code:"invalid-expansion"});
  assert.equal(pack.questions.length,1022);assert.equal(pack.concepts.length,220);
  assert.equal(pack.assets.length,228);assert.equal(pack.sources.length,437);
  assert.deepEqual(pack.topics,old.topics);assert.deepEqual(pack.retiredIds,old.retiredIds);
  assert.deepEqual(pack.sources.slice(0,old.sources.length),old.sources);
  assert.deepEqual(pack.questions.map(q=>q.questionId),old.questions.map(q=>q.questionId));
  assert.deepEqual(pack.concepts.map(c=>c.conceptId),old.concepts.map(c=>c.conceptId));
});

test("5K.8 exactly 110 individually documented decisions; only scoped questions revised",()=>{
  assert.equal(audit.questionCount,110);
  assert.equal(audit.questions.length,110);
  const rows=new Map<string,any>(audit.questions.map((r:any)=>[r.questionId,r]));
  assert.equal(rows.size,110);
  let retained=0,changed=0,outside=0,totalCorrect=0,totalRest=0;
  const prompts=new Set<string>();
  for(const q of pack.questions){
    const pre=oldq.get(q.questionId)!;
    const prompt=q.prompt+"|"+(q.assetId??"");
    assert.ok(!prompts.has(prompt),q.questionId);prompts.add(prompt);
    assert.deepEqual(q.options.map(o=>o.optionId),pre.options.map(o=>o.optionId));
    assert.equal(q.correctOptionId,pre.correctOptionId);
    if(!concepts.has(q.conceptId)){
      assert.deepEqual(q,pre);assert.ok(!rows.has(q.questionId));outside++;continue;
    }
    const row=rows.get(q.questionId);assert.ok(row,q.questionId);assert.ok(row.reason.length>15);
    const fields=changes(pre,q);
    assert.deepEqual(row.fields,fields);
    assert.equal(row.previousRevision,pre.revision);
    assert.equal(row.revision,q.revision);
    assert.ok(fields.every(f=>["prompt","options","rationale","sourceIds","assetId","variantKind"].includes(f)));
    assert.deepEqual(q.sourceIds.slice(0,pre.sourceIds.length),pre.sourceIds);
    assert.equal(row.decision,fields.length?"revised":"retained");
    assert.equal(q.revision,pre.revision+Number(Boolean(fields.length)));
    const changedKinds:Record<string,string>={"question.choux-02": "application", "question.meringue-02": "application", "question.tangzhong-04": "application", "question.blind-bake-05": "application", "question.pate-brisee-04": "terminology", "question.pate-sablee-04": "application", "question.creme-diplomate-04": "mechanism", "question.clafoutis-04": "culture", "question.ganache-05": "mechanism", "question.frangipane-05": "culture", "question.focaccia-04": "mechanism", "question.paris-brest-05": "identification"};
    assert.equal(q.variantKind,changedKinds[q.questionId]??pre.variantKind);
    if(fields.length){changed++;assert.equal(row.migration,"conservative-review-required");}
    else{retained++;assert.deepEqual(q,pre);}
    const lengths=q.options.map(o=>[...o.text].length);
    const i=q.options.findIndex(o=>o.optionId===q.correctOptionId);
    totalCorrect+=lengths[i];totalRest+=lengths.filter((_,k)=>k!==i).reduce((a,b)=>a+b,0)/3;
    assert.equal(new Set(q.options.map(o=>o.text)).size,4);
  }
  assert.deepEqual([outside,changed,retained],[912,51,59]);
  assert.ok(Math.abs(totalCorrect/totalRest-1)<.10,"systematic answer length cue");
});

test("5K.8 concept revisions have documented scope; one corrected image description, all previous image licenses and bytes immutable",async()=>{
  const rows=new Map<string,any>(audit.entityChanges.map((r:any)=>[r.id,r]));
  let count=0;
  for(const c of pack.concepts){
    const pre=oldc.get(c.conceptId)!;
    const fields=changes(pre,c);
    if(fields.length){
      assert.ok(concepts.has(c.conceptId));assert.ok(rows.has(c.conceptId));count++;
      assert.deepEqual(rows.get(c.conceptId).fields,fields);
      assert.equal(c.revision,pre.revision+1);
      assert.deepEqual(c.assetIds.slice(0,pre.assetIds.length),pre.assetIds);
      assert.deepEqual(c.sourceIds.slice(0,pre.sourceIds.length),pre.sourceIds);
    }else assert.deepEqual(c,pre);
  }
  for(const a of pack.assets){
    const pre=olda.get(a.assetId);
    if(!pre)continue;
    assert.deepEqual(await read("0.9.8",a.path),await read("0.9.7",pre.path));
    assert.deepEqual(a.rights,pre.rights);assert.equal(a.sha256,pre.sha256);
    const fields=changes(pre,a);
    if(fields.length){
      assert.equal(a.assetId,"asset.focaccia-photo");
      assert.ok(rows.has(a.assetId));count++;
      assert.deepEqual(fields,["neutralAltText","postAnswerDescription"]);
      assert.deepEqual(rows.get(a.assetId).fields,fields);
      assert.equal(a.revision,pre.revision+1);
      assert.match(a.postAnswerDescription,/inte uttryckligen gräddningsstadiet/);
      assert.equal(pack.questions.find(q=>q.questionId==="question.focaccia-03")!.assetId,a.assetId);
      assert.equal(pack.questions.find(q=>q.questionId==="question.focaccia-05")!.assetId,"asset.focaccia-baked");
    }else assert.deepEqual(a,pre);
  }
  assert.equal(count,rows.size);
  assert.equal(count,20);
});

test("5K.8 fourteen new CC photos use a verified provenance manifest, all 228 assets reachable",async()=>{
  const manifest=JSON.parse(await read("0.9.8","photo-credits.json").then(b=>b.toString("utf8")));
  const prev=JSON.parse(await read("0.9.7","photo-credits.json").then(b=>b.toString("utf8")));
  assert.deepEqual(manifest.images.slice(0,prev.images.length),prev.images);
  assert.equal(manifest.images.length,226);
  assert.equal(newAssets.length,14);
  assert.deepEqual(audit.newAssets,newAssets.map(a=>a.assetId));
  assert.equal(pack.assets.filter(a=>a.origin==="original").length,2);
  assert.equal(pack.assets.filter(a=>a.origin==="generated").length,0);
  const unique=new Set<string>();
  for(const e of manifest.images){
    const a=pack.assets.find(a=>a.assetId===e.assetId)!;
    assert.ok(a&&!unique.has(a.assetId));unique.add(a.assetId);assert.equal(e.path,a.path);
    assert.equal(createHash("sha256").update(await read("0.9.8",a.path)).digest("hex"),e.sha256);
    assert.equal(a.sha256,e.sha256);assert.equal(a.sourceUrl,e.sourcePage);
    assert.ok(e.creator&&e.changes&&e.sourceTitle);
    assert.match(e.originalFileSha1,/^[a-f0-9]{40}$/);assert.match(e.downloadedSha256,/^[a-f0-9]{64}$/);
    assert.equal(e.license,e.adaptedImageLicense);assert.match(e.license,/^CC(?:0 1\.0| BY(?:-SA)? [234]\.[05])$/);
    const credit=imageCredit(a);assert.equal(credit.licenseLabel,e.license);assert.equal(credit.licenseUrl,e.licenseUrl);assert.equal(credit.sourceUrl,new URL(e.sourcePage).href);
    assert.ok(pack.questions.some(q=>q.assetId===a.assetId));
  }
  assert.equal(unique.size,226);
  assert.equal(pack.questions.filter(q=>q.assetId).length,300);
  const lib=await makeKnowledgeLibrary(pack,path=>read("0.9.8",path));
  assert.equal(lib.entries.length,220);
  for(const c of pack.concepts){assert.deepEqual(lib.get(c.conceptId)!.images.map(i=>i.id),c.assetIds);}
  assert.deepEqual(lib.get("concept.focaccia")!.images.map(i=>i.id),["asset.focaccia-photo","asset.focaccia-baked"]);
  assert.deepEqual(lib.get("concept.paris-brest")!.images.map(i=>i.id),["asset.paris-brest-photo","asset.paris-brest-ring"]);
  for(const q of revised){
    if(q.assetId){
      const a=pack.assets.find(a=>a.assetId===q.assetId)!;
      const correct=q.options.find(o=>o.optionId===q.correctOptionId)!.text;
      assert.ok(!a.neutralAltText.toLocaleLowerCase("sv").includes(correct.toLocaleLowerCase("sv")),q.questionId);
    }
  }
});

test("5K.8 whole-bank automated inventory is complete; independent cross-bank review gate remains",()=>{
  assert.equal(inventory.questionCount,1022);assert.equal(inventory.illustrated,300);
  assert.equal(inventory.topics.reduce((n:number,t:any)=>n+t.questions,0),1022);
  assert.equal(inventory.topics.reduce((n:number,t:any)=>n+t.illustrated,0),300);
  const missing=new Set<string>(inventory.topics.flatMap((t:any)=>t.unillustrated));
  assert.equal(missing.size,722);assert.deepEqual([...missing].sort(),pack.questions.filter(q=>!q.assetId).map(q=>q.questionId).sort());
  assert.equal(inventory.topics.reduce((n:number,t:any)=>n+t.possibleVisualPriority.length,0),160);
  assert.deepEqual(inventory.flags.explicitImageReferenceWithoutAsset,[]);assert.deepEqual(inventory.flags.literalAltAnswer,[]);
  for(const t of inventory.topics)for(const id of t.possibleVisualPriority)assert.ok(missing.has(id));
});

test("5K.8 in-memory historical replay conservatively reviews changed question or concept revision, not old answer data",()=>{
  assert.deepEqual(DEFAULT_STUDY_SETTINGS,{questionLimit:null,newConceptLimit:null,continuePractice:true});
  const start=Date.UTC(2026,11,31,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
  let history:readonly ReviewEvent[]=[];
  for(let i=0;i<250;i++){
    const t=start+i*1000;
    const r=planNextQuestion(oldCatalog,history,{sessionId:"5k8-synthetic",nowMs:t,logicalStudyDay:day(t)});
    if(r.kind!=="question")throw Error("unexpected quota");
    const q=oldCatalog.questions.get(r.presentation.questionId)!;
    history=submitAnswer(oldCatalog,history,{presentation:r.presentation,eventId:"5k8-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)}).events;
  }
  const original=structuredClone(history),projection=projectStudy(catalog,history),before=projectStudy(oldCatalog,history);
  assert.deepEqual(history,original);assert.equal(projection.eventCount,250);
  const expected=history.filter(e=>catalog.questions.get(e.questionId)!.revision!==e.questionRevision||catalog.concepts.get(e.conceptId)!.revision!==e.conceptRevision);
  assert.ok(expected.length>0&&expected.length<250);
  assert.equal(Object.values(projection.questions).filter(q=>q.status==="revision-review").length,new Set(expected.map(e=>e.questionId)).size);
  for(const e of history)if(!expected.includes(e))assert.deepEqual(projection.questions[e.questionId],before.questions[e.questionId]);
  const t=start+251000,r=planNextQuestion(catalog,history,{sessionId:"5k8-revised",nowMs:t,logicalStudyDay:day(t)});
  if(r.kind!=="question")throw Error("unexpected quota");
  const q=catalog.questions.get(r.presentation.questionId)!;
  const result=submitAnswer(catalog,history,{presentation:r.presentation,eventId:"5k8-fresh",selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
  assert.equal(result.feedback?.rationale,q.rationale);assert.deepEqual(result.events.slice(0,250),original);
  // Only an in-memory replay. Activation must follow the separate 5L protocol.
});

test("5K.8 preserves option IDs but replaces the incomplete explanation of gas production with a practical diagnostic, with no silent acceptance of old evidence",async()=>{
  const id="question.jast-03",pre=oldq.get(id)!,q=pack.questions.find(q=>q.questionId===id)!;
  assert.equal(pre.options.find(o=>o.optionId===pre.correctOptionId)!.text,"Gasbildning och glutenutveckling är olika funktioner.");
  assert.equal(q.options.find(o=>o.optionId===q.correctOptionId)!.text,"Jästen arbetar långsammare i kyla");
  assert.equal(pre.correctOptionId,q.correctOptionId);assert.equal(q.revision,pre.revision+1);
  const row=audit.questions.find((r:any)=>r.questionId===id);assert.match(row.reason,/abstrakt facit/);assert.equal(row.migration,"conservative-review-required");
  assert.deepEqual(pack.sources.slice(old.sources.length).map(s=>s.sourceId),audit.newSources);
  assert.equal(audit.newSources.length,16);
  for(const id of audit.newSources){assert.ok(pack.questions.some(q=>q.sourceIds.includes(id)));assert.ok(pack.concepts.some(c=>c.sourceIds.includes(id)));}
  // Scope decisions from 5K.1–8 must not overlap.
  const earlier=await Promise.all(["5K1","5K2","5K3","5K4","5K5","5K6","5K7"].map(n=>readFile(new URL(`../docs/EDITORIAL-AUDIT-${n}.json`,import.meta.url),"utf8").then(JSON.parse)));
  const priorIds=new Set(earlier.flatMap(x=>x.questions.map((r:any)=>r.questionId)));
  assert.equal(priorIds.size,912);
  for(const r of audit.questions)assert.ok(!priorIds.has(r.questionId));
  const allReviewed=new Set([...priorIds,...audit.questions.map((r:any)=>r.questionId)]);
  assert.equal(allReviewed.size,1022);
  const ingredientConcepts=new Set(pack.concepts.filter(c=>c.topicIds.includes("topic.ingredients")).map(c=>c.conceptId));
  const ingredientQuestions=pack.questions.filter(q=>ingredientConcepts.has(q.conceptId));
  assert.equal(ingredientQuestions.length,309);assert.ok(ingredientQuestions.every(q=>allReviewed.has(q.questionId)));
  const cultureConcepts=new Set(pack.concepts.filter(c=>c.topicIds.includes("topic.culture")).map(c=>c.conceptId));
  const cultureQuestions=pack.questions.filter(q=>cultureConcepts.has(q.conceptId));
  assert.equal(cultureQuestions.length,245);assert.equal(cultureQuestions.filter(q=>allReviewed.has(q.questionId)).length,245);
  assert.ok(cultureQuestions.every(q=>allReviewed.has(q.questionId)));
  assert.deepEqual([...allReviewed].sort(),pack.questions.map(q=>q.questionId).sort());
  const bakingQuestions=pack.questions.filter(q=>concepts.has(q.conceptId));
  assert.equal(bakingQuestions.length,110);assert.ok(bakingQuestions.every(q=>allReviewed.has(q.questionId)));
  assert.ok(pack.topics.every(t=>pack.questions.filter(q=>pack.concepts.some(c=>c.conceptId===q.conceptId&&c.topicIds.includes(t.topicId))).every(q=>allReviewed.has(q.questionId))));
});
