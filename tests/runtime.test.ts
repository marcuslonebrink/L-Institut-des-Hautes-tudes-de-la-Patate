import test from "node:test";
import assert from "node:assert/strict";
import { readFile,mkdtemp,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { makeStudyCatalog,openStudyRuntime,planNextQuestion,submitAnswer,projectStudy,DAY_MS,StudyError,KNOWLEDGE_CHECK_SETTINGS } from "../core/study/index.ts";
import { openNodeSqliteStore } from "../core/storage/node-sqlite.ts";
import type { ReviewEvent,SessionPlan,AnswerInput } from "../core/study/types.ts";
const pack=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(pack,{mode:"fixture"});
const scope={packId:cat.packId,contentVersion:cat.contentVersion};
const start=Date.UTC(2026,0,1,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
const args=(t:number,sessionId="s")=>({sessionId,nowMs:t,logicalStudyDay:day(t)});
function answer(plan:SessionPlan,id:string,correct=true):AnswerInput{
  if(plan.kind!=="question")throw Error("Expected question");
  const p=plan.presentation,q=cat.questions.get(p.questionId)!;
  return {eventId:id,presentation:p,selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:p.presentedAtMs,logicalStudyDay:day(p.presentedAtMs)};
}
const code=(c:string)=>(e:unknown)=>e instanceof StudyError&&e.code===c;
async function withStore(fn:(store:ReturnType<typeof openNodeSqliteStore>,path:string)=>Promise<void>){
  const dir=await mkdtemp(join(tmpdir(),"patate-test-")),path=join(dir,"study.db"),store=openNodeSqliteStore(path,scope);
  try{await fn(store,path);}finally{store.close();await rm(dir,{recursive:true,force:true});}
}
const runtime=(store:Parameters<typeof openStudyRuntime>[1]["store"])=>openStudyRuntime(pack,{store,mode:"fixture"});
test("disk-backed runtime matches full reference over many responses, then reopens",()=>withStore(async(store,path)=>{
  const rt=await runtime(store);let events:readonly ReviewEvent[]=[];
  for(let i=0;i<48;i++){
    const t=start+Math.floor(i/6)*DAY_MS+i*11*60_000,a=args(t);
    const plan=await rt.plan(a);assert.deepEqual(plan,planNextQuestion(cat,events,a));
    const reply=answer(plan,"e"+i,i%5!==0),ref=submitAnswer(cat,events,reply),actual=await rt.submit(reply);
    assert.deepEqual(actual.event,ref.event);assert.deepEqual(actual.projection,ref.projection);assert.deepEqual(actual.feedback,ref.feedback);
    events=ref.events;
  }
  const store2=openNodeSqliteStore(path,scope);
  try{const reopened=await runtime(store2);assert.deepEqual(await reopened.snapshot(),projectStudy(cat,events));assert.deepEqual((await store2.read()).events,events);}finally{store2.close();}
}));
test("double tap, different event IDs, conflicting option and stale offer",()=>withStore(async(store)=>{
  const rt=await runtime(store),p=await rt.plan(args(start)),other=await rt.plan(args(start,"other")),a=answer(p,"a");
  assert.equal((await rt.submit(a)).status,"recorded");
  assert.equal((await rt.submit(a)).status,"already-recorded");
  assert.equal((await rt.submit({...a,eventId:"new"})).status,"already-recorded");
  await assert.rejects(rt.submit(answer(p,"wrong",false)),code("presentation-conflict"));
  await assert.rejects(rt.submit(answer(other,"b")),code("stale-presentation"));
  assert.equal((await store.readHead()).count,1);
}));
test("two SQLite connections enforce atomic compare-and-swap",()=>withStore(async(store,path)=>{
  const other=openNodeSqliteStore(path,scope);
  try{
    const h=await store.readHead(),a=answer(planNextQuestion(cat,[],args(start)),"a"),b=answer(planNextQuestion(cat,[],args(start,"other")),"b");
    const e=submitAnswer(cat,[],a).event,f=submitAnswer(cat,[],b).event;
    assert.equal((await store.append({expected:h,event:e})).kind,"committed");
    assert.equal((await other.append({expected:h,event:f})).kind,"conflict");
    assert.deepEqual((await other.read()).events,[e]);
  }finally{other.close();}
}));
test("concurrent runtimes never lose or double-write a response",()=>withStore(async(store,path)=>{
  const other=openNodeSqliteStore(path,scope);
  try{
    const rt=await runtime(store),rt2=await runtime(other),p=await rt.plan(args(start)),p2=await rt2.plan(args(start,"other")),a=answer(p,"a"),b=answer(p2,"b");
    const results=await Promise.allSettled([rt.submit(a),rt2.submit(b)]);
    assert.equal(results.filter(r=>r.status==="fulfilled").length,1);const rejected=results.find(r=>r.status==="rejected")!;
    assert.ok(["storage-conflict","stale-presentation"].includes(rejected.reason.code));
    assert.equal((await store.readHead()).count,1);assert.deepEqual(await rt.snapshot(),await rt2.snapshot());
  }finally{other.close();}
}));
for(const failure of ["before","after","bad-ack"]){
  test("uncertain transaction "+failure+" retries safely",()=>withStore(async(store)=>{
    let first=true;
    const wrapped={...store,async append(input:Parameters<typeof store.append>[0]){
      if(!first)return store.append(input);
      first=false;if(failure==="before")throw Error("before commit");
      const r=await store.append(input);
      if(failure==="after")throw Error("lost acknowledgement");
      return {...r,head:input.expected};
    }};
    const rt=await runtime(wrapped),a=answer(await rt.plan(args(start)),"a");
    await assert.rejects(rt.submit(a),code("storage-outcome-unknown"));
    assert.equal((await rt.submit(a)).status,failure==="before"?"recorded":"already-recorded");
    assert.equal((await store.readHead()).count,1);
  }));
}
test("wrong content version refuses open without discarding history",()=>withStore(async(store,path)=>{
  const rt=await runtime(store);await rt.submit(answer(await rt.plan(args(start)),"a"));
  assert.throws(()=>openNodeSqliteStore(path,{...scope,contentVersion:"9.0.0"}),code("storage-scope-mismatch"));
  assert.equal((await store.readHead()).count,1);
}));
test("replay rejects changed schedule after external corruption",()=>withStore(async(store,path)=>{
  const rt=await runtime(store);await rt.submit(answer(await rt.plan(args(start)),"a"));
  const db=new DatabaseSync(path);try{const e=(await store.read()).events[0];e.nextSchedule.dueAtMs+=1;db.prepare("UPDATE study_event SET body=?").run(JSON.stringify(e));}finally{db.close();}
  await assert.rejects(runtime(store));
}));
test("live runtime refuses disappearance of previously verified history",()=>withStore(async(store,path)=>{
  const rt=await runtime(store);await rt.submit(answer(await rt.plan(args(start)),"a"));
  const db=new DatabaseSync(path);try{db.exec("DELETE FROM study_event");}finally{db.close();}
  await assert.rejects(rt.snapshot(),code("invalid-storage"));await assert.rejects(rt.plan(args(start)),code("invalid-storage"));
}));
test("returned data cannot mutate the verified in-memory cursor",()=>withStore(async(store)=>{
  const rt=await runtime(store),a=answer(await rt.plan(args(start)),"a"),result=await rt.submit(a);
  result.event.eventId="modified";result.projection.questions[a.presentation.questionId].totalAttempts=999;
  assert.deepEqual(await rt.snapshot(),projectStudy(cat,(await store.read()).events));
}));
test("real store integrates optional delayed first-answer mode",()=>withStore(async(store)=>{
  const rt=await runtime(store),a=answer(await rt.plan(args(start)),"a");await rt.submit(a);
  const control={...args(start+DAY_MS,"control"),settings:KNOWLEDGE_CHECK_SETTINGS};
  const p=await rt.plan(control);assert.equal(p.kind,"question");
  if(p.kind!=="question")throw Error("expected control");
  assert.equal(p.presentation.reason,"knowledge-check");assert.notEqual(p.presentation.questionId,a.presentation.questionId);
  await rt.submit(answer(p,"b",false));
  const progress=await rt.progress(control.nowMs,control.logicalStudyDay);
  assert.deepEqual(progress.delayedFirstAnswers,{attempted:1,correct:0});assert.equal(progress.totalAnswers,2);
}));
test("release pilot assets, free rotation, delayed controls and persistence work together",async()=>{
  const dir=new URL("../content/packs/gastronomy-core/",import.meta.url),readAsset=(p:string)=>readFile(new URL(p,dir));
  const pilot=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
  const catalog=await makeStudyCatalog(pilot,{mode:"release",readAsset});
  const tmp=await mkdtemp(join(tmpdir(),"patate-pilot-")),path=join(tmp,"pilot.db");
  const store=openNodeSqliteStore(path,{packId:catalog.packId,contentVersion:catalog.contentVersion});
  try{
    const rt=await openStudyRuntime(pilot,{store,readAsset});
    const reply=async(t:number,i:number,control=false)=>{
      const p=await rt.plan({...args(t,control?"checks":"practice"),...(control?{settings:KNOWLEDGE_CHECK_SETTINGS}:{})});
      if(p.kind!=="question")throw Error(JSON.stringify(p));
      const r=await rt.submit({eventId:"pilot-"+i,presentation:p.presentation,selectedOptionId:catalog.questions.get(p.presentation.questionId)!.correctOptionId,answeredAtMs:t,logicalStudyDay:day(t)});
      return r.event;
    };
    for(let i=0;i<20;i++)await reply(start,i);
    assert.equal((await rt.progress(start,day(start))).control.readyConcepts,0);
    const later=start+DAY_MS;assert.equal((await rt.progress(later,day(later))).control.readyConcepts,20);
    const prior=(await store.read()).events;
    for(let i=20;i<40;i++){const e=await reply(later,i,true);assert.ok(!prior.some(p=>p.questionId===e.questionId));}
    const result=await rt.progress(later,day(later));
    assert.deepEqual(result.delayedFirstAnswers,{attempted:20,correct:20});assert.equal(result.control.readyConcepts,0);
    assert.equal((await rt.plan({...args(later,"checks"),settings:KNOWLEDGE_CHECK_SETTINGS})).kind,"stop");
    for(let i=40;i<160;i++)await reply(later,i);
    const exhausted=await rt.progress(later+DAY_MS,day(later+DAY_MS));
    assert.equal(exhausted.control.unansweredVariants,0);assert.equal(exhausted.totalAnswers,160);
    assert.equal((await rt.plan(args(later+DAY_MS))).kind,"question");
    assert.deepEqual(await rt.snapshot(),projectStudy(catalog,(await store.read()).events));
  }finally{store.close();await rm(tmp,{recursive:true,force:true});}
});

test("detailed progress reads verified ledger without appends and refreshes across runtimes",()=>withStore(async(store,path)=>{
  const rt=await runtime(store),other=openNodeSqliteStore(path,scope);
  try{
    const rt2=await runtime(other);
    const before=await rt.detailedProgress(start,day(start));
    assert.equal(before.todayAnswers,0);
    const a=answer(await rt2.plan(args(start)),"detail-a");
    await rt2.submit(a);
    const stable=await other.read();
    const d=await rt.detailedProgress(start,day(start));
    assert.equal(d.todayAnswers,1);
    assert.equal(d.summary.totalAnswers,1);
    assert.equal(d.concepts.find(c=>c.conceptId===a.presentation.conceptId)?.attempts,1);
    assert.deepEqual(await rt.detailedProgress(start,day(start)),d);
    assert.deepEqual(await store.read(),stable);
    assert.equal((await rt.detailedProgress(start+DAY_MS,day(start+DAY_MS))).todayAnswers,0);
    assert.deepEqual(await store.read(),stable);
  }finally{other.close();}
}));
