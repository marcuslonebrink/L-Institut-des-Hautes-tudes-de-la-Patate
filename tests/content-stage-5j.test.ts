import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openNodeSqliteStore } from "../core/storage/node-sqlite.ts";
import type { ContentPack } from "../core/content/types.ts";
import { imageCredit } from "../core/content/image-credits.ts";
import { createHash } from "node:crypto";
import { validateContentPack } from "../core/content/validator.ts";
import { validatePackTransition } from "../core/content/transition.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { makeKnowledgeLibrary } from "../core/library/index.ts";
import { DEFAULT_STUDY_SETTINGS, planNextQuestion, submitAnswer } from "../core/study/session.ts";
import { assertAdditiveExpansion } from "../core/study/expansion.ts";
import { projectStudy } from "../core/study/ledger.ts";
import type { ReviewEvent } from "../core/study/types.ts";

const oldDir=new URL("../content/candidates/gastronomy-core-0.8.0/",import.meta.url);
const dir=new URL("../content/candidates/gastronomy-core-0.9.0/",import.meta.url);
const old:ContentPack=JSON.parse(await readFile(new URL("pack.json",oldDir),"utf8"));
const pack:ContentPack=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
const readAsset=(path:string)=>readFile(new URL(path,dir));
const catalog=await makeStudyCatalog(pack,{mode:"release",readAsset});
const oldCatalog=await makeStudyCatalog(old,{mode:"release",readAsset:path=>readFile(new URL(path,oldDir))});
const lib=await makeKnowledgeLibrary(pack,readAsset);
const additions=pack.questions.slice(old.questions.length);
const start=Date.UTC(2026,11,30,12);
const day=(ms:number)=>new Date(ms).toISOString().slice(0,10);

test("5J candidate passes release and strictly additive transition; active bank unchanged",async()=>{
  const validation=await validateContentPack(pack,{mode:"release",readAsset});
  assert.equal(validation.ok,true);
  assert.deepEqual(validation.diagnostics,[]);
  assert.deepEqual(validatePackTransition(old,pack).diagnostics,[]);
  assert.equal(old.contentVersion,"0.8.0");
  assert.equal(pack.contentVersion,"0.9.0");
  assert.equal(pack.packId,old.packId);
  assert.equal(pack.topics.length,7);
  assert.equal(pack.concepts.length,220);
  assert.equal(pack.questions.length,1022);
  assert.equal(pack.sources.length,363);
  assert.equal(pack.assets.length,150);
  // Not merely compatible revisions: 5J changes zero bytes of the original
  // entities or retired IDs. Exact additive snapshot is a separate gate.
  for(const key of ["topics","concepts","questions","assets","sources"] as const){
    assert.deepEqual(pack[key].slice(0,old[key].length),old[key],key);
  }
  assert.deepEqual(pack.retiredIds,old.retiredIds);
  const active=JSON.parse(await readFile(new URL("../content/candidates/gastronomy-core-0.3.0/pack.json",import.meta.url),"utf8"));
  assert.throws(()=>assertAdditiveExpansion(active,pack),{code:"invalid-expansion"});
  for(const a of old.assets)assert.deepEqual(await readAsset(a.path),await readFile(new URL(a.path,oldDir)));
});

test("5J coverage: every new concept has at least 3 text questions and 3+ variant types",()=>{
  for(const c of pack.concepts){
    const qs=pack.questions.filter(q=>q.conceptId===c.conceptId);
    assert.ok(qs.length>=4,c.conceptId);
    assert.ok(new Set(qs.map(q=>q.variantKind)).size>=3,c.conceptId);
    assert.ok(qs.some(q=>!q.assetId),c.conceptId);
    if(!old.concepts.some(o=>o.conceptId===c.conceptId))assert.ok(qs.filter(q=>!q.assetId).length>=3,c.conceptId);
    for(const a of c.assetIds)assert.ok(qs.some(q=>q.assetId===a),a);
    for(const q of qs)assert.ok(q.sourceIds.length>0&&q.rationale.trim().length>0,q.questionId);
  }
  assert.equal(additions.length,117);
  const pictures=pack.questions.filter(q=>q.assetId);
  assert.equal(pictures.length,190);
  assert.equal(new Set(pictures.map(q=>q.assetId)).size,150);
  assert.ok(pictures.every(q=>pack.concepts.find(c=>c.conceptId===q.conceptId)?.assetIds.includes(q.assetId!)));
  const promptKey=(q:ContentPack["questions"][number])=>q.prompt.trim()+"|"+(q.assetId??"");
  assert.equal(new Set(additions.map(promptKey)).size,additions.length);
  assert.ok(additions.every(q=>!old.questions.some(s=>promptKey(s)===promptKey(q))));
});

test("5J new option order is balanced and lengths pass diagnostic screen",()=>{
  const positions=[0,0,0,0];
  let longest=0,shortest=0,totalCorrect=0,totalRest=0;
  for(const q of additions){
    assert.equal(q.shuffleAllowed,true);
    const i=q.options.findIndex(o=>o.optionId===q.correctOptionId);
    positions[i]++;
    const lengths=q.options.map(o=>[...o.text].length);
    const rest=lengths.filter((_,k)=>k!==i);
    longest+=Number(lengths[i]>Math.max(...rest));
    shortest+=Number(lengths[i]<Math.min(...rest));
    totalCorrect+=lengths[i];totalRest+=rest.reduce((a,b)=>a+b,0)/3;
  }
  assert.deepEqual(positions,[30,29,29,29]);
  assert.ok(longest<=Math.ceil(additions.length*.30),String(longest));
  assert.ok(shortest<=Math.ceil(additions.length*.30),String(shortest));
  assert.ok(Math.abs(totalCorrect/totalRest-1)<.05,"systematic length cue");
});

test("5J all 220 concepts, images and original terms are reachable in the real library",()=>{
  assert.equal(lib.entries.length,220);
  assert.equal(lib.topics.length,7);
  for(const c of pack.concepts){
    const e=lib.get(c.conceptId)!;
    assert.equal(e.title,c.title);
    assert.deepEqual(e.images.map(x=>x.id),c.assetIds);
    assert.ok(e.sources.length);
    assert.ok(lib.search(c.title).some(x=>x.id===c.conceptId));
    for(const t of c.originalTerms)assert.ok(lib.search(t.text).some(x=>x.id===c.conceptId),t.text);
  }
  assert.deepEqual(lib.search("","topic.baking").length,24);
  assert.ok(lib.search("大根").some(x=>x.id==="concept.daikon"));
  assert.ok(lib.search("طحينة").some(x=>x.id==="concept.tahini"));
  assert.ok(lib.search("Χαλλούμι").some(x=>x.id==="concept.halloumi"));
  assert.ok(lib.search("김치").some(x=>x.id==="concept.kimchi"));
  assert.ok(lib.search("पनीर").some(x=>x.id==="concept.paneer"));
  for (const [term,id] of [["échalote","shallot"],["麻婆豆腐","mapo-tofu"],["חלה","challah"],["pommes Anna","pommes-anna"],["აჭარული ხაჭაპური","adjarian-khachapuri"],["فتوش","fattoush"],["فول مدمس","ful-medames"],["ته‌دیگ","tahdig"],["दाल तड़का","dal-tadka"],["ثوم","toum"],["Wurzelpetersilie","root-parsley"],["gougères","gougeres"],["بابا غنوج","baba-ganoush"],["gnudi","gnudi"],["cacio e pepe","cacio-e-pepe"],["beurre clarifié","clarified-butter"],["crème brûlée","creme-brulee"],["枝豆","edamame"],["小白菜","pak-choi"],["chicon","endive"],["비빔밥","bibimbap"],["おにぎり","onigiri"],["இட்லி","idli"],["தோசை","dosa"]]) {
    assert.ok(lib.search(term).some(x=>x.id==="concept."+id),term);
  }
});

test("5J candidate rejects a damaged new image and is NOT a storage migration",async()=>{
  await assert.rejects(makeStudyCatalog(pack,{mode:"release",readAsset:async path=>{
    const bytes=await readAsset(path);if(path==="assets/rutabaga.webp")bytes[bytes.length-1]^=1;return bytes;
  }}),{code:"invalid-catalog"});
  const plan=planNextQuestion(oldCatalog,[],{sessionId:"old-synthetic",nowMs:start,logicalStudyDay:day(start)});
  assert.equal(plan.kind,"question");
  if(plan.kind!=="question")throw Error("unexpected plan");
  const e=submitAnswer(oldCatalog,[],{eventId:"old-synthetic-answer",presentation:plan.presentation,selectedOptionId:oldCatalog.questions.get(plan.presentation.questionId)!.correctOptionId,answeredAtMs:start,logicalStudyDay:day(start)});
  assert.equal(e.events[0].contentVersion,"0.8.0");
  const directory=await mkdtemp(join(tmpdir(),"patate-expansion-5j-"));
  const path=join(directory,"study.db");
  const oldScope={packId:old.packId,contentVersion:old.contentVersion};
  const proposedScope={packId:pack.packId,contentVersion:pack.contentVersion};
  try{
    const original=openNodeSqliteStore(path,oldScope);
    let snapshot;
    try{
      assert.equal((await original.append({expected:await original.readHead(),event:e.event})).kind,"committed");
      snapshot=await original.read();
    } finally {original.close();}
    assert.throws(()=>openNodeSqliteStore(path,proposedScope),{code:"storage-scope-mismatch"});
    const reopened=openNodeSqliteStore(path,oldScope);
    try{assert.deepEqual(await reopened.read(),snapshot)}finally{reopened.close()}
  } finally {await rm(directory,{force:true,recursive:true})}
});

test("5J study engine can visit all 1022 questions and keep studying without a quota",()=>{
  assert.deepEqual(DEFAULT_STUDY_SETTINGS,{questionLimit:null,newConceptLimit:null,continuePractice:true});
  let history:readonly ReviewEvent[]=[];
  const seen=new Set<string>(),concepts=new Set<string>(),visual=new Set<string>();
  for(let i=0;i<1052;i++){
    const t=start+i*1000;
    const plan=planNextQuestion(catalog,history,{sessionId:"expansion-intensive-synthetic",nowMs:t,logicalStudyDay:day(t)});
    assert.equal(plan.kind,"question");
    if(plan.kind!=="question")throw Error("unexpected stop");
    assert.equal(plan.stats.remaining,null);
    assert.equal(plan.stats.answered,i);
    assert.ok(!plan.stats.newConceptsPaused);
    const p=plan.presentation,q=catalog.questions.get(p.questionId)!;
    assert.ok(history.slice(-2).every(e=>e.conceptId!==p.conceptId));
    if(i<220)assert.equal(p.reason,"new-concept");
    else if(i<1022)assert.equal(p.reason,"extra-variant");
    else assert.equal(p.reason,"extra-practice");
    const result=submitAnswer(catalog,history,{presentation:p,eventId:"candidate-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
    assert.equal(result.feedback?.correct,true);
    assert.ok(result.feedback?.rationale);
    history=result.events;seen.add(p.questionId);concepts.add(p.conceptId);
    if(q.assetId)visual.add(q.assetId);
  }
  assert.equal(seen.size,1022);
  assert.equal(concepts.size,220);
  assert.equal(visual.size,150);
  const result=projectStudy(catalog,history);
  assert.equal(result.eventCount,1052);
  assert.ok(Object.values(result.concepts).every(c=>c.classification==="learning"&&c.evidence.length===1));
});

test("5J photographic candidate contains only two immutable diagrams and 148 licensed photos with matching provenance",async()=>{
  const manifest=JSON.parse(await readFile(new URL("photo-credits.json",dir),"utf8"));
  const oldManifest=JSON.parse(await readFile(new URL("photo-credits.json",oldDir),"utf8"));
  assert.deepEqual(manifest.images.slice(0,oldManifest.images.length),oldManifest.images);
  assert.equal(manifest.images.length,148);
  assert.equal(pack.assets.filter(a=>a.origin==="generated").length,0);
  assert.equal(pack.assets.filter(a=>a.origin==="original").length,2);
  assert.equal(pack.assets.filter(a=>a.origin==="third-party").length,148);
  const known=new Set<string>();
  for(const entry of manifest.images){
    const asset=pack.assets.find(a=>a.assetId===entry.assetId)!;
    assert.ok(asset);
    assert.ok(!known.has(entry.assetId));known.add(entry.assetId);
    assert.ok(asset.assetId.endsWith("-photo")&&asset.origin==="third-party");
    assert.equal(entry.path,asset.path);
    assert.equal(entry.sha256,asset.sha256);
    assert.equal(createHash("sha256").update(await readAsset(asset.path)).digest("hex"),entry.sha256);
    assert.ok(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(entry.sourcePage));
    assert.equal(asset.sourceUrl,entry.sourcePage);
    assert.match(entry.originalFileSha1,/^[a-f0-9]{40}$/);
    assert.match(entry.downloadedSha256,/^[a-f0-9]{64}$/);
    assert.ok(["original","wikimedia-thumbnail"].includes(entry.downloadedVariant));
    assert.ok(/^CC(?:0 1\.0| BY(?:-SA)? [234]\.[05])$/.test(entry.license));
    assert.equal(entry.adaptedImageLicense,entry.license);
    assert.ok(entry.creator&&entry.sourceTitle&&entry.changes);
    assert.equal(entry.credit,asset.rights.attribution);
    assert.equal(asset.rights.licenseOrPermission,`${entry.license} (${entry.licenseUrl})`);
    assert.equal(asset.rights.status,"cleared");
    const credit=imageCredit(asset);
    assert.equal(credit.licenseLabel,entry.license);
    assert.equal(credit.licenseUrl,entry.licenseUrl);
    assert.equal(credit.sourceUrl,new URL(entry.sourcePage).href);
    const question=pack.questions.find(q=>q.assetId===asset.assetId)!;
    assert.ok(question.revision>=1);
    if(!old.assets.some(a=>a.assetId===asset.assetId)){
      assert.deepEqual(entry.transform.size,[1024,768]);
      assert.ok(["original","wikimedia-thumbnail"].includes(entry.downloadedVariant));
      assert.ok(!asset.neutralAltText.toLocaleLowerCase("sv").includes(question.options.find(o=>o.optionId===question.correctOptionId)!.text.toLocaleLowerCase("sv")));
    }
    const entryInLibrary=lib.get(question.conceptId)!;
    assert.deepEqual(entryInLibrary.images.find(i=>i.id===asset.assetId)!.credit,credit);
  }
  assert.equal(known.size,148);
});

test("5J preserves every projection of mixed 0.1.1/0.2.0/0.3.0/0.8.0 synthetic history without granting migration",async()=>{
  const pilotDir=new URL("../content/packs/gastronomy-core/",import.meta.url);
  const pilot:ContentPack=JSON.parse(await readFile(new URL("pack.json",pilotDir),"utf8"));
  const pilotCatalog=await makeStudyCatalog(pilot,{mode:"release",readAsset:path=>readFile(new URL(path,pilotDir))});
  const middleDir=new URL("../content/candidates/gastronomy-core-0.2.0/",import.meta.url);
  const mid:ContentPack=JSON.parse(await readFile(new URL("pack.json",middleDir),"utf8"));
  const midCatalog=await makeStudyCatalog(mid,{mode:"release",readAsset:path=>readFile(new URL(path,middleDir))});
  const activeDir=new URL("../content/candidates/gastronomy-core-0.3.0/",import.meta.url);
  const active:ContentPack=JSON.parse(await readFile(new URL("pack.json",activeDir),"utf8"));
  const activeCatalog=await makeStudyCatalog(active,{mode:"release",readAsset:path=>readFile(new URL(path,activeDir))});
  let history:readonly ReviewEvent[]=[];
  for(let i=0;i<220;i++){
    const cat=i<20?pilotCatalog:i<55?midCatalog:i<85?activeCatalog:oldCatalog,t=start+i*1000;
    const plan=planNextQuestion(cat,history,{sessionId:"mixed-synthetic",nowMs:t,logicalStudyDay:day(t)});
    if(plan.kind!=="question")throw Error("unexpected plan");
    const q=cat.questions.get(plan.presentation.questionId)!;
    const result=submitAnswer(cat,history,{presentation:plan.presentation,eventId:"mix-"+i,selectedOptionId:i%7?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:t,logicalStudyDay:day(t)});
    history=result.events;
  }
  assert.deepEqual(new Set(history.map(e=>e.contentVersion)),new Set(["0.1.1","0.2.0","0.3.0","0.8.0"]));
  const copy=structuredClone(history);
  const a=projectStudy(oldCatalog,history),b=projectStudy(catalog,history),empty=projectStudy(catalog,[]);
  assert.equal(b.eventCount,a.eventCount);
  for(const [id,q] of Object.entries(a.questions))assert.deepEqual(b.questions[id],q);
  for(const [id,c] of Object.entries(a.concepts))assert.deepEqual(b.concepts[id],c);
  for(const [id,q] of Object.entries(b.questions))if(!oldCatalog.questions.has(id))assert.deepEqual(q,empty.questions[id]);
  for(const [id,c] of Object.entries(b.concepts))if(!oldCatalog.concepts.has(id))assert.deepEqual(c,empty.concepts[id]);
  assert.deepEqual(history,copy);
});
