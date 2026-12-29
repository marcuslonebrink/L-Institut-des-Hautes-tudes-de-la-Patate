import test from "node:test";
import assert from "node:assert/strict";
import { readFile,mkdtemp,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { makeStudyCatalog,planNextQuestion,submitAnswer } from "../core/study/index.ts";
import { OLD_SCOPE,NEW_SCOPE,validateExpansionSnapshot } from "../core/study/expansion.ts";
import { openNodeSqliteStore,inspectNodeExpansion,activateNodeExpansion } from "../core/storage/node-sqlite.ts";

const oldDir=new URL("../content/packs/gastronomy-core/",import.meta.url),nextDir=new URL("../content/candidates/gastronomy-core-0.2.0/",import.meta.url);
const load=async(dir:URL)=>makeStudyCatalog(JSON.parse(await readFile(new URL("pack.json",dir),"utf8")),{mode:"release",readAsset:p=>readFile(new URL(p,dir))});
const old=await load(oldDir),next=await load(nextDir);
async function fixture(fn:(path:string)=>Promise<void>){
  const dir=await mkdtemp(join(tmpdir(),"patate-migration-"));
  try{await fn(join(dir,"study.db"));}finally{await rm(dir,{recursive:true,force:true});}
}
async function seed(path:string){
  const store=openNodeSqliteStore(path,OLD_SCOPE);
  try{
    for(let i=0;i<8;i++){
      const saved=await store.read(),now=Date.UTC(2026,0,i+1),day=new Date(now).toISOString().slice(0,10);
      const p=planNextQuestion(old,saved.events,{sessionId:"historical-"+i,nowMs:now,logicalStudyDay:day});
      assert.equal(p.kind,"question");if(p.kind!=="question")throw Error();
      const q=old.questions.get(p.presentation.questionId)!;
      const event=submitAnswer(old,saved.events,{presentation:p.presentation,eventId:"historical-"+i,selectedOptionId:i%3===0?q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId:q.correctOptionId,answeredAtMs:now,logicalStudyDay:day}).event;
      await store.append({expected:saved.head,event});
    }
  }finally{store.close();}
}
function raw(path:string){const db=new DatabaseSync(path);try{return db.prepare("SELECT * FROM study_event ORDER BY sequence").all();}finally{db.close();}}
test("additive migration retains raw ledger, mixed correctness, delay evidence and supports new answers",async()=>fixture(async path=>{
  await seed(path);const before=raw(path),snapshot=inspectNodeExpansion(path);
  const request=validateExpansionSnapshot(old,next,snapshot);
  const migrated=activateNodeExpansion(path,request);
  assert.deepEqual(migrated,{...snapshot.head,...NEW_SCOPE});assert.deepEqual(raw(path),before);
  assert.throws(()=>openNodeSqliteStore(path,OLD_SCOPE),{code:"storage-scope-mismatch"});
  const store=openNodeSqliteStore(path,NEW_SCOPE);
  try{
    const saved=await store.read();assert.deepEqual(saved.events,snapshot.events);
    const now=Date.UTC(2026,0,10),day="2026-01-10";
    const p=planNextQuestion(next,saved.events,{sessionId:"new-version",nowMs:now,logicalStudyDay:day});
    assert.equal(p.kind,"question");if(p.kind!=="question")throw Error();
    const q=next.questions.get(p.presentation.questionId)!;
    const event=submitAnswer(next,saved.events,{presentation:p.presentation,eventId:"new-answer",selectedOptionId:q.correctOptionId,answeredAtMs:now,logicalStudyDay:day}).event;
    assert.equal((await store.append({expected:saved.head,event})).kind,"committed");
    assert.equal((await store.read()).events.at(-1)?.contentVersion,"0.2.0");
    assert.deepEqual(raw(path).slice(0,8),before);
  }finally{store.close();}
}));
test("body change with same head cannot pass snapshot CAS; no activation",async()=>fixture(async path=>{
  await seed(path);const snapshot=inspectNodeExpansion(path),request=validateExpansionSnapshot(old,next,snapshot);
  const db=new DatabaseSync(path);try{db.exec("UPDATE study_event SET body=body||' ' WHERE sequence=1");}finally{db.close();}
  const changed=raw(path);
  assert.throws(()=>activateNodeExpansion(path,request),{code:"storage-conflict"});
  assert.deepEqual(raw(path),changed);
  assert.equal(inspectNodeExpansion(path).head.contentVersion,"0.1.1");
}));
test("failed SQL activation rolls back; invalid old projection never passes gate",async()=>fixture(async path=>{
  await seed(path);const snapshot=inspectNodeExpansion(path),request=validateExpansionSnapshot(old,next,snapshot),before=raw(path);
  const db=new DatabaseSync(path);try{db.exec("CREATE TRIGGER stop_migration BEFORE UPDATE ON study_scope BEGIN SELECT RAISE(ABORT,'synthetic'); END;");}finally{db.close();}
  assert.throws(()=>activateNodeExpansion(path,request));assert.deepEqual(raw(path),before);
  assert.deepEqual(inspectNodeExpansion(path),snapshot);
  const bad=structuredClone(snapshot);(bad.events[0] as any).correct=!bad.events[0].correct;
  assert.throws(()=>validateExpansionSnapshot(old,next,bad));
}));

const activeDir=new URL("../content/candidates/gastronomy-core-0.3.0/",import.meta.url);
const active=await load(activeDir);
const activeScope={packId:active.packId,contentVersion:active.contentVersion};
async function appendSynthetic(path:string,cat:typeof old,i:number){
  const store=openNodeSqliteStore(path,cat);
  try{
    const saved=await store.read(),now=Date.UTC(2026,1,i+1),day=new Date(now).toISOString().slice(0,10);
    const p=planNextQuestion(cat,saved.events,{sessionId:"stage5d-"+i,nowMs:now,logicalStudyDay:day});
    if(p.kind!=="question")throw Error("No question");
    const q=cat.questions.get(p.presentation.questionId)!;
    const event=submitAnswer(cat,saved.events,{presentation:p.presentation,eventId:"stage5d-"+i,selectedOptionId:i%3===0?q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId:q.correctOptionId,answeredAtMs:now,logicalStudyDay:day}).event;
    assert.equal((await store.append({expected:saved.head,event})).kind,"committed");
    return event;
  }finally{store.close();}
}
async function seedMixed(path:string){
  await seed(path);
  const initial=inspectNodeExpansion(path);
  activateNodeExpansion(path,validateExpansionSnapshot(old,next,initial));
  for(let i=0;i<8;i++)await appendSynthetic(path,next,i);
}
test("5D actual sequential storage transition with both old scopes and exact raw ledger",async()=>fixture(async path=>{
  await seedMixed(path);
  const snapshot=inspectNodeExpansion(path),rows=raw(path);
  assert.deepEqual(new Set(snapshot.events.map(e=>e.contentVersion)),new Set(["0.1.1","0.2.0"]));
  assert.throws(()=>validateExpansionSnapshot(next,active,snapshot),{code:"invalid-expansion"});
  const req=validateExpansionSnapshot(next,active,snapshot,old);
  const liveOld=openNodeSqliteStore(path,NEW_SCOPE);
  try{
    assert.deepEqual(activateNodeExpansion(path,req),{...snapshot.head,...activeScope});
    await assert.rejects(liveOld.append({expected:snapshot.head,event:snapshot.events[0]}),{code:"storage-scope-mismatch"});
  }finally{liveOld.close();}
  assert.deepEqual(raw(path),rows);
  assert.throws(()=>inspectNodeExpansion(path),{code:"storage-scope-mismatch"});
  assert.throws(()=>activateNodeExpansion(path,req),{code:"storage-scope-mismatch"});
  assert.throws(()=>openNodeSqliteStore(path,OLD_SCOPE),{code:"storage-scope-mismatch"});
  assert.throws(()=>openNodeSqliteStore(path,NEW_SCOPE),{code:"storage-scope-mismatch"});
  const newEvent=await appendSynthetic(path,active,8);
  assert.equal(newEvent.contentVersion,"0.3.0");
  const current=openNodeSqliteStore(path,activeScope);
  try{assert.deepEqual((await current.read()).events,[...snapshot.events,newEvent]);}finally{current.close();}
  assert.deepEqual(raw(path).slice(0,rows.length),rows);
}));
test("5D direct 0.1.1 upgrade, intermediate-only installation, and empty predecessors",async()=>{
  for(const [from,seeded] of [[old,true],[next,true],[old,false],[next,false]] as const)await fixture(async path=>{
    if(seeded){if(from===old)await seed(path);else await appendSynthetic(path,next,0);}
    else openNodeSqliteStore(path,from).close();
    const snapshot=inspectNodeExpansion(path),before=raw(path);
    const request=validateExpansionSnapshot(from,active,snapshot,old);
    assert.deepEqual(activateNodeExpansion(path,request),{...snapshot.head,...activeScope});
    assert.deepEqual(raw(path),before);
    const store=openNodeSqliteStore(path,activeScope);
    try{assert.deepEqual((await store.read()).events,snapshot.events);}finally{store.close();}
  });
});
test("5D mixed snapshot CAS detects same-head change, stale append, SQL rollback and wrong target",async()=>fixture(async path=>{
  await seedMixed(path);
  let snapshot=inspectNodeExpansion(path),req=validateExpansionSnapshot(next,active,snapshot,old);
  await appendSynthetic(path,next,8);
  assert.throws(()=>activateNodeExpansion(path,req),{code:"storage-conflict"});
  snapshot=inspectNodeExpansion(path);req=validateExpansionSnapshot(next,active,snapshot,old);
  let db=new DatabaseSync(path);try{db.exec("UPDATE study_event SET body=body||' ' WHERE sequence=1");}finally{db.close();}
  let before=raw(path);
  assert.throws(()=>activateNodeExpansion(path,req),{code:"storage-conflict"});
  assert.deepEqual(raw(path),before);
  snapshot=inspectNodeExpansion(path);req=validateExpansionSnapshot(next,active,snapshot,old);
  assert.throws(()=>activateNodeExpansion(path,{...req,target:{...activeScope,contentVersion:"0.4.0"}}),{code:"invalid-storage"});
  db=new DatabaseSync(path);try{db.exec("CREATE TRIGGER stop5d BEFORE UPDATE ON study_scope BEGIN SELECT RAISE(ABORT,'synthetic'); END;");}finally{db.close();}
  assert.throws(()=>activateNodeExpansion(path,req));assert.deepEqual(raw(path),before);
  assert.deepEqual(inspectNodeExpansion(path),snapshot);
}));
test("5D rejects unsupported scope and mislabelled future question in an older event",async()=>{
  await fixture(async path=>{
    const unsupported={packId:old.packId,contentVersion:"0.1.0"};
    openNodeSqliteStore(path,unsupported).close();
    assert.throws(()=>inspectNodeExpansion(path),{code:"storage-scope-mismatch"});
  });
  await fixture(async path=>{
    // A genuine middle-version event marked as pilot would replay on the
    // superset if its future-only question ID were not checked separately.
    const store=openNodeSqliteStore(path,next);
    const history=await store.read();store.close();
    // Build valid later-only event directly using deterministic actual plan.
    let events:typeof history.events=[];
    let event;
    for(let i=0;i<52;i++){
      const now=Date.UTC(2026,0,1)+i*1000;
      const plan=planNextQuestion(next,events,{sessionId:"future-id",nowMs:now,logicalStudyDay:"2026-01-01"});
      if(plan.kind!=="question")throw Error();
      const q=next.questions.get(plan.presentation.questionId)!;
      const result=submitAnswer(next,events,{presentation:plan.presentation,eventId:"future-"+i,selectedOptionId:q.correctOptionId,answeredAtMs:now,logicalStudyDay:"2026-01-01"});
      events=result.events;
      if(!old.questions.has(q.questionId)){event=result.event;break;}
    }
    assert.ok(event);
    const fake=events.map(e=>({...e,contentVersion:"0.1.1"}));
    assert.throws(()=>validateExpansionSnapshot(next,active,{head:{...NEW_SCOPE,count:fake.length,lastEventId:fake.at(-1)!.eventId},events:fake,fingerprint:"0".repeat(64)},old));
  });
});
