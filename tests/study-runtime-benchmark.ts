/** Synthetic disk-backed benchmark, not device performance. Seed valid history
 * in bulk outside measured region, then measure actual open/replay and five
 * plan + validated durable SQLite appends. Temporary databases only. */
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { readFile,mkdtemp,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { makeStudyCatalog, advanceSchedule, projectStudy, presentationId, DAY_MS, STUDY_MODEL_VERSION, openStudyRuntime } from "../core/study/index.ts";
import { openNodeSqliteStore } from "../core/storage/node-sqlite.ts";
import type { ReviewEvent,Schedule } from "../core/study/types.ts";
const input=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const cat=await makeStudyCatalog(input,{mode:"fixture"});
const q=cat.questions.values().next().value!,c=cat.concepts.get(q.conceptId)!;
const start=Date.UTC(2026,0,1,12),day=(t:number)=>new Date(t).toISOString().slice(0,10);
const med=(v:number[])=>Math.round([...v].sort((a,b)=>a-b)[Math.floor(v.length/2)]*100)/100;
for(const n of [1000,10000,20000]){
  const h:ReviewEvent[]=[];let prior:Schedule|null=null;
  for(let i=0;i<n;i++){
    const t=start+i*DAY_MS,correct=i%11!==0,sessionId="api-bench-"+i;
    const next=advanceSchedule(prior,correct,t);
    h.push({eventId:"api-bench-"+i,sequence:i+1,presentationId:presentationId(sessionId,1,i),sessionId,sessionOrdinal:1,packId:cat.packId,contentVersion:cat.contentVersion,schedulerVersion:STUDY_MODEL_VERSION,questionId:q.questionId,questionRevision:q.revision,conceptId:c.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,correct,presentedAtMs:t,answeredAtMs:t,logicalStudyDay:day(t),previousSchedule:prior,nextSchedule:next});prior=next;
  }
  const dir=await mkdtemp(join(tmpdir(),"patate-bench-")),path=join(dir,"study.db");
  const scope={packId:cat.packId,contentVersion:cat.contentVersion};
  const store=openNodeSqliteStore(path,scope);
  try{
    const seed=new DatabaseSync(path);
    try{
      seed.exec("BEGIN IMMEDIATE");
      const stmt=seed.prepare("INSERT INTO study_event(sequence,event_id,presentation_id,body) VALUES(?,?,?,?)");
      for(const e of h)stmt.run(e.sequence,e.eventId,e.presentationId,JSON.stringify(e));
      seed.exec("COMMIT");
    }finally{seed.close();}
    const opened=performance.now(),rt=await openStudyRuntime(input,{store,mode:"fixture"}),startupMs=Math.round((performance.now()-opened)*100)/100;
    const timings:number[]=[];
    for(let i=0;i<5;i++){
      const nowMs=start+(n+i)*DAY_MS,sessionId="bench-"+n+"-"+i,t=performance.now();
      const p=await rt.plan({sessionId,nowMs,logicalStudyDay:day(nowMs)});
      if(p.kind!=="question")throw Error("unexpected stop");
      const r=await rt.submit({eventId:"next-"+n+"-"+i,presentation:p.presentation,selectedOptionId:cat.questions.get(p.presentation.questionId)!.correctOptionId,answeredAtMs:nowMs,logicalStudyDay:day(nowMs)});
      timings.push(performance.now()-t);assert.equal(r.status,"recorded");
    }
    const saved=await store.read();assert.equal(saved.head.count,n+5);
    assert.deepEqual(await rt.snapshot(),projectStudy(cat,saved.events));
    console.log(JSON.stringify({syntheticEvents:n,trials:5,startupMs,durablePlanAndAnswerMedianMs:med(timings)}));
  }finally{store.close();await rm(dir,{recursive:true,force:true});}
}
