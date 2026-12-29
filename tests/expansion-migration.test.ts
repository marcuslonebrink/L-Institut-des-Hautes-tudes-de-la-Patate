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
