import test from "node:test";
import assert from "node:assert/strict";
import {readFile,mkdtemp,rm,copyFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {readEvidenceInputs,snapshotDir,verifyReviewedManifest} from "../scripts/verify-evidence-manifest.ts";
import {verifyRevisionBank,revisionCatalog,revisionSourceCatalog} from "../core/study/revision-bank.ts";
import {LEGACY_VERSIONS,TARGET_VERSION,REVISION_SCOPE} from "../core/study/revision-scope.ts";
import {validateRevisionSnapshot} from "../core/study/revision-activation.ts";
import {projectStudy,presentationId} from "../core/study/ledger.ts";
import {advanceSchedule} from "../core/study/schedule.ts";
import {STUDY_MODEL_VERSION} from "../core/study/types.ts";
import type {Catalog,ReviewEvent} from "../core/study/types.ts";
import {openNodeSqliteStore,inspectNodeRevision,activateNodeRevision,inspectNodeExpansion,activateNodeExpansion} from "../core/storage/node-sqlite.ts";
import {validateExpansionSnapshot} from "../core/study/expansion.ts";
import {connectRevisionStudyBridge} from "../app/android-store.ts";
import type {NativeStudyBridge} from "../app/android-store.ts";
import {openRevisionStudyRuntime} from "../core/study/runtime.ts";

const {manifestBytes,bytes}=await readEvidenceInputs();
const {manifest}=verifyReviewedManifest(manifestBytes,bytes);
const inputs={manifestBytes,snapshots:bytes,readAsset:(p:string)=>readFile(new URL(p,snapshotDir(TARGET_VERSION)))};
const bank=await verifyRevisionBank(inputs);
const old=revisionSourceCatalog(bank,"0.3.0"),target=revisionCatalog(bank);
const cats=LEGACY_VERSIONS.map(v=>revisionSourceCatalog(bank,v));
const scope=(c:Catalog)=>({packId:c.packId,contentVersion:c.contentVersion});
const day0=Date.UTC(2026,0,1);
function event(cat:Catalog,events:readonly ReviewEvent[],id:string,correct:boolean):ReviewEvent{
  const q=cat.questions.get(id)!;
  assert.ok(q,id);
  const c=cat.concepts.get(q.conceptId)!;
  const n=events.length+1,sessionId="revision-"+n,now=day0+n*86400000;
  const previous=cat===target?projectStudy(cat,events).questions[id].schedule:
    [...events].reverse().find(e=>e.questionId===id&&e.questionRevision===q.revision&&e.conceptRevision===c.revision)?.nextSchedule??null;
  return {eventId:"event-"+n,sequence:n,sessionId,sessionOrdinal:1,presentationId:presentationId(sessionId,1,n-1),...scope(cat),schedulerVersion:STUDY_MODEL_VERSION,questionId:id,questionRevision:q.revision,conceptId:c.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,correct,presentedAtMs:now,answeredAtMs:now,logicalStudyDay:new Date(now).toISOString().slice(0,10),previousSchedule:previous,nextSchedule:advanceSchedule(previous,correct,now)};
}
const snapshot=(cat:Catalog,events:ReviewEvent[])=>({head:{...scope(cat),count:events.length,lastEventId:events.at(-1)?.eventId??null},events,fingerprint:"0".repeat(64)});
for(const mode of ["right","wrong","mixed"] as const)test("5L.2 every historical question: "+mode,()=>{
  const events:ReviewEvent[]=[];
  for(const id of old.questions.keys())events.push(event(old,events,id,mode==="right"||(mode==="mixed"&&events.length%3!==0)));
  const original=structuredClone(events),before=projectStudy(old,events),after=projectStudy(target,events);
  validateRevisionSnapshot(bank,snapshot(old,events));
  assert.deepEqual(events,original);
  const counts={scheduled:0,"revision-review":0,unseen:0};
  for(const q of Object.values(after.questions))counts[q.status]++;
  assert.deepEqual(counts,{scheduled:264,"revision-review":66,unseen:692});
  for(const r of manifest.questions){
    const q=after.questions[r.questionId];
    assert.equal(q.totalAttempts,1);
    assert.deepEqual(q.schedule,r.decision==="repeat"?null:before.questions[r.questionId].schedule);
  }
  assert.equal(after.eventCount,330);
  const eligible=events.filter(e=>manifest.questions.find(r=>r.questionId===e.questionId)!.decision!=="repeat");
  assert.equal(Object.values(after.concepts).reduce((n,c)=>n+c.currentAttempts,0),264);
  assert.equal(Object.values(after.concepts).reduce((n,c)=>n+c.currentErrors,0),eligible.filter(e=>!e.correct).length);
  for(const c of Object.values(after.concepts))for(const e of c.evidence)assert.ok(eligible.some(x=>x.eventId===e.eventId&&x.correct));
});
test("5L.2 mixed versions, inherited schedules, pending repeat and new failure",()=>{
  const events:ReviewEvent[]=[];
  for(const cat of cats)events.push(event(cat,events,"question.mise-en-place-01",true));
  const carried=events.at(-1)!.nextSchedule;
  for(const id of ["brunoise-01","brunoise-02","brunoise-03"])events.push(event(old,events,"question."+id,true));
  const before=projectStudy(old,events),after=projectStudy(target,events);
  const cid=old.questions.get("question.brunoise-03")!.conceptId;
  assert.equal(before.concepts[cid].classification,"mastered");
  assert.equal(after.concepts[cid].classification,"needs-practice");
  assert.equal(after.concepts[cid].reason,"changed-content");
  assert.deepEqual(after.questions["question.mise-en-place-01"].schedule,carried);
  const repeated=event(target,events,"question.brunoise-03",false);
  assert.equal(repeated.previousSchedule,null);events.push(repeated);
  const reviewed=projectStudy(target,events);
  assert.equal(reviewed.concepts[cid].reason,"recent-error");
  assert.equal(reviewed.concepts[cid].currentErrors,1);
  assert.equal(reviewed.concepts[cid].revisionInvalidatedEvidence,false);
  assert.equal(reviewed.concepts[cid].evidence.length,0);
  const carryFailure=event(target,events,"question.mise-en-place-01",false);
  assert.deepEqual(carryFailure.previousSchedule,carried);events.push(carryFailure);
  assert.equal(projectStudy(target,events).questions[carryFailure.questionId].schedule?.incorrectCount,1);
  const bad=structuredClone(events);bad.at(-1)!.previousSchedule=null;
  bad.at(-1)!.nextSchedule=advanceSchedule(null,false,carryFailure.answeredAtMs);
  assert.throws(()=>projectStudy(target,bad),{code:"invalid-history"});
  assert.throws(()=>projectStudy(target,[...events,event(old,events,"question.brunoise-01",true)]),{code:"invalid-history"});
});
test("5L.2 runtime cannot authorize different manifest, missing/changed pack or missing image",async()=>{
  await assert.rejects(verifyRevisionBank({...inputs,manifestBytes:new Uint8Array([...manifestBytes,10])}));
  const missing=new Map(bytes);missing.delete("0.1.1");
  await assert.rejects(verifyRevisionBank({...inputs,snapshots:missing}));
  for(const v of [...LEGACY_VERSIONS,TARGET_VERSION]){
    const changed=new Map(bytes);changed.set(v,new Uint8Array([...bytes.get(v)!,10]));
    await assert.rejects(verifyRevisionBank({...inputs,snapshots:changed}));
  }
  await assert.rejects(verifyRevisionBank({...inputs,readAsset:async()=>new Uint8Array()}));
});
test("5L.2 exact historical validation rejects forged scope, revision, facit, variant, options and schedule",()=>{
  const later=[...old.questions.keys()].find(id=>!cats[0].questions.has(id))!;
  const e=event(old,[],later,true);
  for(const mutate of [
    (x:ReviewEvent)=>{x.contentVersion="0.1.1";},
    (x:ReviewEvent)=>{x.contentVersion="0.4.0";},
    (x:ReviewEvent)=>{x.questionRevision++;},
    (x:ReviewEvent)=>{x.conceptRevision++;},
    (x:ReviewEvent)=>{x.correct=false;x.nextSchedule=advanceSchedule(null,false,x.answeredAtMs);},
    (x:ReviewEvent)=>{x.variantKind=x.variantKind==="definition"?"application":"definition";},
    (x:ReviewEvent)=>{x.optionOrder[0]="option.fake";},
    (x:ReviewEvent)=>{x.nextSchedule.dueAtMs++;}
  ]){const bad=structuredClone(e);mutate(bad);assert.throws(()=>validateRevisionSnapshot(bank,snapshot(old,[bad])));}
});
async function fixture(fn:(path:string)=>Promise<void>){
  const dir=await mkdtemp(join(tmpdir(),"patate-revision-"));
  try{await fn(join(dir,"study.db"));}finally{await rm(dir,{recursive:true,force:true});}
}
function raw(path:string){const db=new DatabaseSync(path);try{return db.prepare("SELECT * FROM study_event ORDER BY sequence").all();}finally{db.close();}}
async function seed(path:string,cat:Catalog,ids:string[]){
  const s=openNodeSqliteStore(path,scope(cat));
  try{for(const id of ids){const saved=await s.read();await s.append({expected:saved.head,event:event(cat,saved.events,id,saved.events.length%2===0)});}}finally{s.close();}
}
function bridge(path:string):NativeStudyBridge{
  const use=async <T>(sc:ReturnType<typeof scope>,fn:(s:ReturnType<typeof openNodeSqliteStore>)=>Promise<T>)=>{
    const s=openNodeSqliteStore(path,sc);try{return await fn(s);}finally{s.close();}
  };
  return {open:({scope})=>use(scope,s=>s.readHead()),readHead:({scope})=>use(scope,s=>s.readHead()),read:({scope})=>use(scope,s=>s.read()),append:({scope,...input})=>use(scope,s=>s.append(input)),inspectRevision:async()=>inspectNodeRevision(path),activateRevision:async request=>activateNodeRevision(path,request)};
}
for(const cat of cats)test("5L.2 direct and empty predecessor "+cat.contentVersion,async()=>{
  for(const seeded of [true,false])await fixture(async path=>{
    await seed(path,cat,seeded?["question.mise-en-place-01"]:[]);
    const rows=raw(path),saved=inspectNodeRevision(path);
    const store=await connectRevisionStudyBridge(bank,bridge(path));
    assert.deepEqual((await store.read()).events,saved.events);
    assert.deepEqual(raw(path),rows);
    assert.deepEqual(await store.readHead(),{...saved.head,...REVISION_SCOPE});
    assert.throws(()=>openNodeSqliteStore(path,scope(cat)),{code:"storage-scope-mismatch"});
    assert.throws(()=>inspectNodeRevision(path),{code:"storage-scope-mismatch"});
    const b=bridge(path);b.activateRevision=async()=>{throw Error("unexpected second activation")};
    assert.deepEqual(await (await connectRevisionStudyBridge(bank,b)).read(),await store.read());
  });
});
test("5L.2 sequential 0.1.1 → 0.2.0 → 0.3.0 → 0.9.9, CAS, restart and backup",async()=>fixture(async path=>{
  await seed(path,cats[0],["question.mise-en-place-01"]);
  activateNodeExpansion(path,validateExpansionSnapshot(cats[0],cats[1],inspectNodeExpansion(path)));
  await seed(path,cats[1],["question.mise-en-place-01"]);
  activateNodeExpansion(path,validateExpansionSnapshot(cats[1],cats[2],inspectNodeExpansion(path),cats[0]));
  await seed(path,cats[2],["question.mise-en-place-01"]);
  const stale=validateRevisionSnapshot(bank,inspectNodeRevision(path));
  await seed(path,old,["question.brunoise-03"]);
  assert.throws(()=>activateNodeRevision(path,stale),{code:"storage-conflict"});
  const req=validateRevisionSnapshot(bank,inspectNodeRevision(path));
  let db=new DatabaseSync(path);try{db.exec("UPDATE study_event SET body=body||' ' WHERE sequence=1");}finally{db.close();}
  assert.throws(()=>activateNodeRevision(path,req),{code:"storage-conflict"});
  const pre=inspectNodeRevision(path),rows=raw(path),valid=validateRevisionSnapshot(bank,pre);
  assert.throws(()=>activateNodeRevision(path,{...valid,manifestSha256:"0".repeat(64)}));
  assert.throws(()=>activateNodeRevision(path,{...valid,target:{...REVISION_SCOPE,contentVersion:"0.9.8"}}));
  db=new DatabaseSync(path);try{db.exec("CREATE TRIGGER stop5l BEFORE UPDATE ON study_scope BEGIN SELECT RAISE(ABORT,'synthetic'); END;");}finally{db.close();}
  assert.throws(()=>activateNodeRevision(path,valid));
  assert.deepEqual(inspectNodeRevision(path),pre);assert.deepEqual(raw(path),rows);
  db=new DatabaseSync(path);try{db.exec("DROP TRIGGER stop5l");}finally{db.close();}
  const b=bridge(path),store=await connectRevisionStudyBridge(bank,b);
  const runtime=await openRevisionStudyRuntime(bank,store);
  const now=day0+10*86400000,plan=await runtime.plan({sessionId:"new-runtime",nowMs:now,logicalStudyDay:"2026-01-11"});
  assert.equal(plan.kind,"question");if(plan.kind!=="question")throw Error();
  const result=await runtime.submit({presentation:plan.presentation,eventId:"real-runtime",selectedOptionId:target.questions.get(plan.presentation.questionId)!.correctOptionId,answeredAtMs:now,logicalStudyDay:"2026-01-11"});
  assert.equal(result.event.contentVersion,TARGET_VERSION);
  assert.deepEqual(raw(path).slice(0,rows.length),rows);
  const saved=await store.read();
  await copyFile(path,path+".backup");
  assert.deepEqual(await (await connectRevisionStudyBridge(bank,bridge(path+".backup"))).read(),saved);
  assert.deepEqual(projectStudy(target,saved.events),projectStudy(target,(await (await connectRevisionStudyBridge(bank,b)).read()).events));
}));
