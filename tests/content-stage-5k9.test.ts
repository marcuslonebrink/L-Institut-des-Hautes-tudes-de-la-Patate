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
import { assertAdditiveExpansion, allowedExpansion } from "../core/study/expansion.ts";
import { imageCredit } from "../core/content/image-credits.ts";
import type { ReviewEvent } from "../core/study/types.ts";
const dir=(v:string)=>new URL(v==="0.1.1"?"../content/packs/gastronomy-core/":`../content/candidates/gastronomy-core-${v}/`,import.meta.url);
const bytes=(v:string,path:string)=>readFile(new URL(path,dir(v)));
const json=async(v:string,path:string)=>JSON.parse((await bytes(v,path)).toString("utf8"));
const doc=async(path:string)=>JSON.parse(await readFile(new URL("../docs/"+path,import.meta.url),"utf8"));
const old:ContentPack=await json("0.9.8","pack.json"),pack:ContentPack=await json("0.9.9","pack.json"),active:ContentPack=await json("0.3.0","pack.json");
const audit=await doc("EDITORIAL-AUDIT-5K9.json"),cross=await doc("EDITORIAL-CROSSCHECK-5K9.json"),inventory=await doc("EDITORIAL-INVENTORY-5K9.json"),report=await doc("REVISION-REPORT-5K9.json");
const oldq=new Map(old.questions.map(q=>[q.questionId,q])),newq=new Map(pack.questions.map(q=>[q.questionId,q])),oldc=new Map(old.concepts.map(c=>[c.conceptId,c])),newc=new Map(pack.concepts.map(c=>[c.conceptId,c]));
const diff=(a:object,b:object)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!["revision","reviewedOn"].includes(k)&&JSON.stringify((a as Record<string,unknown>)[k])!==JSON.stringify((b as Record<string,unknown>)[k])).sort();
const hash=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
const catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:path=>bytes("0.9.9",path)});
const activeCatalog=await makeStudyCatalog(active,{mode:"release",readAsset:path=>bytes("0.3.0",path)});

test("5K.9 complete immutable chain, valid release and direct transitions; no runtime activation", async()=>{
  assert.equal(report.snapshots.length,20);assert.equal(report.transitions.length,19);
  const versions=report.snapshots.map((s:any)=>s.version);assert.equal(versions[0],"0.1.1");assert.equal(versions.at(-1),"0.9.9");
  let previous:ContentPack|undefined;
  for(const s of report.snapshots){
    const b=await bytes(s.version,"pack.json"),p:ContentPack=JSON.parse(b.toString("utf8"));
    assert.equal(hash(b),s.sha256);assert.equal(p.contentVersion,s.version);
    assert.deepEqual([p.questions.length,p.concepts.length,p.sources.length,p.assets.length],[s.questions,s.concepts,s.sources,s.assets]);
    const v=await validateContentPack(p,{mode:"release",readAsset:path=>bytes(s.version,path)});
    assert.equal(v.ok,true);assert.deepEqual(v.diagnostics,[]);
    if(previous)assert.deepEqual(validatePackTransition(previous,p),{ok:true,diagnostics:[]});
    previous=p;
  }
  for(const v of ["0.1.1","0.2.0","0.3.0"]){
    const from:ContentPack=await json(v,"pack.json");
    assert.deepEqual(validatePackTransition(from,pack),{ok:true,diagnostics:[]});
    assert.equal(allowedExpansion(from,pack),false);
    assert.throws(()=>assertAdditiveExpansion(from,pack),{code:"invalid-expansion"});
  }
  assert.deepEqual(pack.retiredIds,old.retiredIds);assert.deepEqual(pack.topics,old.topics);
  assert.deepEqual(pack.questions.map(q=>q.questionId),old.questions.map(q=>q.questionId));
  assert.deepEqual(pack.concepts.map(c=>c.conceptId),old.concepts.map(c=>c.conceptId));
  assert.equal(pack.questions.length,1022);assert.equal(pack.concepts.length,220);
});

test("5K.9 all 1022 individual review records, final audited changes only",async()=>{
  const prior=new Set<string>(),revisedPrior=new Set<string>();
  for(let n=1;n<=8;n++){
    const a=await doc(`EDITORIAL-AUDIT-5K${n}.json`);
    for(const r of a.questions){assert.ok(!prior.has(r.questionId),r.questionId);prior.add(r.questionId);if(r.decision==="revised")revisedPrior.add(r.questionId);}
  }
  assert.equal(prior.size,1022);assert.equal(revisedPrior.size,506);
  assert.deepEqual([...prior].sort(),[...newq.keys()].sort());
  const rows=new Map<string,any>(audit.questions.map((r:any)=>[r.questionId,r]));
  assert.equal(rows.size,20);
  let count=0;
  for(const q of pack.questions){
    const p=oldq.get(q.questionId)!;
    const d=diff(p,q);assert.deepEqual(q.options.map(o=>o.optionId),p.options.map(o=>o.optionId));assert.equal(q.correctOptionId,p.correctOptionId);
    if(!d.length){assert.deepEqual(p,q);assert.ok(!rows.has(q.questionId));continue;}
    const r=rows.get(q.questionId);assert.ok(r);assert.deepEqual(d,r.fields);assert.equal(q.revision,p.revision+1);
    assert.equal(r.migration,"conservative-review-required");count++;
  }
  assert.equal(count,20);assert.equal(new Set([...revisedPrior,...rows.keys()]).size,513);
  const entities=new Map<string,any>(audit.entityChanges.map((r:any)=>[r.id,r]));
  assert.equal(entities.size,11);
  for(const c of pack.concepts){const p=oldc.get(c.conceptId)!,d=diff(p,c);if(!d.length){assert.deepEqual(p,c);continue;}assert.deepEqual(d,entities.get(c.conceptId).fields);assert.equal(c.revision,p.revision+1);}
  assert.deepEqual(newc.get("concept.salsa-verde-italian")!.prerequisiteIds,[]);
  assert.deepEqual(newc.get("concept.fava-bean")!.prerequisiteIds,[]);
  assert.ok(newc.get("concept.falafel")!.prerequisiteIds.includes("concept.fava-bean"));
  assert.deepEqual(pack.sources.slice(0,old.sources.length),old.sources);
  assert.deepEqual(pack.sources.slice(old.sources.length).map(s=>s.sourceId),audit.newSources);
});

test("5K.9 cross-check candidates and exact duplicate prompts reviewed; one source URL may support multiple topics",async()=>{
  assert.equal(cross.baseSha256,hash(await bytes("0.9.8","pack.json")));
  assert.equal(cross.pairs.length,186);assert.equal(cross.thematicChecks.length,8);
  const pairs=new Set<string>();
  for(const row of cross.pairs){assert.ok(row.ids.every((id:string)=>newq.has(id)));assert.notEqual(row.ids[0],row.ids[1]);const key=[...row.ids].sort().join("|");assert.ok(!pairs.has(key));pairs.add(key);assert.ok(row.reason.length>15);assert.ok(["distinct-images","intentional-transfer","differentiated","different-visual-context","distinct-focus"].includes(row.decision));if(row.decision==="differentiated")assert.ok(row.ids.some((id:string)=>oldq.get(id)!.revision!==newq.get(id)!.revision));}
  assert.equal(cross.pairs.filter((r:any)=>r.decision==="differentiated").length,19);
  assert.deepEqual(cross.sourceUrlDecisions.map(({url,sourceIds}:any)=>({url,sourceIds})),inventory.sharedSourceUrls);
  for(const g of inventory.identicalNormalizedPrompts){assert.ok(g.questions.every((q:any)=>q.assetId));assert.equal(new Set(g.questions.map((q:any)=>q.assetId)).size,g.questions.length);}
  assert.deepEqual(Object.values(inventory.flags),[[],[],[],[]]);
  assert.equal(new Set(pack.questions.map(q=>q.prompt+"|"+(q.assetId??""))).size,1022);
});

test("5K.9 full image and source integrity, all 228 assets and 441 sources reachable",async()=>{
  assert.deepEqual(pack.assets,old.assets);
  assert.deepEqual(await bytes("0.9.9","photo-credits.json"),await bytes("0.9.8","photo-credits.json"));
  const manifest=await json("0.9.9","photo-credits.json");
  assert.equal(manifest.images.length,226);assert.equal(pack.sources.length,441);
  const assets=new Map(pack.assets.map(a=>[a.assetId,a])),seen=new Set<string>();
  for(const a of pack.assets){const b=await bytes("0.9.9",a.path);assert.equal(hash(b),a.sha256);assert.deepEqual(b,await bytes("0.9.8",a.path));assert.ok(pack.questions.some(q=>q.assetId===a.assetId));assert.ok(pack.concepts.some(c=>c.assetIds.includes(a.assetId)));assert.ok(!seen.has(a.sha256));seen.add(a.sha256);}
  for(const e of manifest.images){const a=assets.get(e.assetId)!;assert.ok(a);assert.equal(e.path,a.path);assert.equal(e.sha256,a.sha256);assert.equal(e.sourcePage,a.sourceUrl);assert.equal(e.license,e.adaptedImageLicense);assert.match(e.license,/^CC(?:0 1\.0| BY(?:-SA)? [234]\.[05])$/);const c=imageCredit(a);assert.equal(c.licenseLabel,e.license);assert.equal(c.licenseUrl,e.licenseUrl);assert.equal(c.sourceUrl,new URL(e.sourcePage).href);assert.ok(e.creator&&e.changes&&e.credit&&e.originalFileSha1&&e.downloadedSha256);}
  const library=await makeKnowledgeLibrary(pack,path=>bytes("0.9.9",path));
  assert.equal(library.entries.length,220);
  for(const c of pack.concepts){assert.ok(pack.questions.some(q=>q.conceptId===c.conceptId));assert.deepEqual(library.get(c.conceptId)!.images.map(i=>i.id),c.assetIds);}
  for(const s of pack.sources)assert.ok(pack.questions.some(q=>q.sourceIds.includes(s.sourceId))||pack.concepts.some(c=>c.sourceIds.includes(s.sourceId)),s.sourceId);
  assert.equal(pack.questions.filter(q=>q.assetId).length,300);assert.equal(inventory.topics.reduce((n:number,t:any)=>n+t.possibleVisualPriority.length,0),160);
});

test("5K.9 exact revision report covers each historical scope, never authorizes changed evidence",async()=>{
  for(const s of report.legacyScopes){
    const p:ContentPack=await json(s.from,"pack.json"),c=new Map(p.concepts.map(c=>[c.conceptId,c]));
    assert.equal(s.rows.length,p.questions.length);assert.equal(s.newQuestions,pack.questions.length-p.questions.length);
    assert.equal(s.sourceSnapshotSha256,hash(await bytes(s.from,"pack.json")));assert.equal(s.targetSnapshotSha256,hash(await bytes("0.9.9","pack.json")));
    const rows=new Map<string,any>(s.rows.map((r:any)=>[r.questionId,r]));
    let exact=0;
    for(const q of p.questions){const r=rows.get(q.questionId);assert.ok(r);const t=newq.get(q.questionId)!,nc=newc.get(q.conceptId)!;const oldConcept=c.get(q.conceptId)!;assert.equal(r.authorizedEquivalence,false);assert.equal(r.fromQuestionRevision,q.revision);assert.equal(r.toQuestionRevision,t.revision);assert.equal(r.fromConceptRevision,oldConcept.revision);assert.equal(r.toConceptRevision,nc.revision);const unchanged=q.revision===t.revision&&oldConcept.revision===nc.revision;if(unchanged)exact++;assert.equal(r.decision==="preserve-existing-evidence",unchanged);assert.equal(r.correctOptionIdUnchanged,true);assert.equal(r.correctTextChanged,q.options.find(o=>o.optionId===q.correctOptionId)!.text!==t.options.find(o=>o.optionId===t.correctOptionId)!.text);}
    assert.equal(s.counts["preserve-existing-evidence"],exact);
    assert.equal(Object.values(s.counts).reduce<number>((n,x)=>n+Number(x),0),p.questions.length);
  }
  const s=report.legacyScopes.find((s:any)=>s.from==="0.3.0");assert.deepEqual(s.counts,{"preserve-existing-evidence":1,"review-candidate-not-authorized":24,"conservative-repeat":305});
});

test("5K.9 full active-bank synthetic replay preserves every historic event; no change to default unlimited study",()=>{
  assert.deepEqual(DEFAULT_STUDY_SETTINGS,{questionLimit:null,newConceptLimit:null,continuePractice:true});
  const start=Date.UTC(2026,11,31,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
  let history:readonly ReviewEvent[]=[];
  for(let i=0;i<330;i++){
    const t=start+i*1000,r=planNextQuestion(activeCatalog,history,{sessionId:"5k9-synthetic",nowMs:t,logicalStudyDay:day(t)});
    if(r.kind!=="question")throw Error("unexpected quota");
    const q=activeCatalog.questions.get(r.presentation.questionId)!;
    history=submitAnswer(activeCatalog,history,{presentation:r.presentation,eventId:"5k9-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)}).events;
  }
  assert.equal(new Set(history.map(e=>e.questionId)).size,330);
  const copy=structuredClone(history),before=projectStudy(activeCatalog,history),after=projectStudy(catalog,history);
  assert.deepEqual(history,copy);assert.equal(after.eventCount,330);
  assert.equal(Object.values(after.questions).filter(q=>q.status==="revision-review").length,329);
  assert.equal(Object.values(after.questions).filter(q=>q.status==="scheduled").length,1);
  assert.equal(Object.values(after.questions).filter(q=>q.status==="unseen").length,692);
  for(const q of Object.values(after.questions))if(q.status==="scheduled")assert.deepEqual(q,before.questions[q.questionId]);
  const t=start+331000,r=planNextQuestion(catalog,history,{sessionId:"5k9-new",nowMs:t,logicalStudyDay:day(t)});
  if(r.kind!=="question")throw Error("unexpected quota");
  const q=catalog.questions.get(r.presentation.questionId)!;
  const result=submitAnswer(catalog,history,{presentation:r.presentation,eventId:"5k9-new",selectedOptionId:q.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
  assert.equal(result.feedback?.rationale,q.rationale);assert.deepEqual(result.events.slice(0,330),copy);
  // In-memory simulation only; activation/CAS/rollback and physical acceptance remain 5L.
});
