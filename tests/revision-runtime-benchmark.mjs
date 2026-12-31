/** Synthetic reference benchmark, not a phone measurement. All data is
 * generated locally in temporary databases; no actual study data or key. */
import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {readEvidenceInputs,snapshotDir} from "../scripts/verify-evidence-manifest.ts";
import {verifyRevisionBank,revisionCatalog,revisionSourceCatalog} from "../core/study/revision-bank.ts";
import {validateRevisionSnapshot} from "../core/study/revision-activation.ts";
import {openNodeSqliteStore,inspectNodeRevision,activateNodeRevision} from "../core/storage/node-sqlite.ts";
import {advanceSchedule,DAY_MS,STUDY_MODEL_VERSION,projectStudy,presentationId} from "../core/study/index.ts";
import {openRevisionStudyRuntime} from "../core/study/runtime.ts";

const clock=()=>performance.now(),round=n=>Math.round(n*100)/100;
const t0=Date.UTC(2026,0,1),day=t=>new Date(t).toISOString().slice(0,10);
const {manifestBytes,bytes}=await readEvidenceInputs();
const begin=clock();
const bank=await verifyRevisionBank({manifestBytes,snapshots:bytes,readAsset:p=>readFile(new URL(p,snapshotDir("0.9.9")))});
console.log(JSON.stringify({verifiedBankMs:round(clock()-begin)}));
const old=revisionSourceCatalog(bank,"0.3.0"),target=revisionCatalog(bank),questions=[...old.questions.values()];
const scope=cat=>({packId:cat.packId,contentVersion:cat.contentVersion});
function bodyDigest(path,n){
  const db=new DatabaseSync(path,{readOnly:true}),hash=createHash("sha256");
  try{
    for(const row of db.prepare("SELECT sequence,event_id,presentation_id,body FROM study_event WHERE sequence<=? ORDER BY sequence").iterate(n)){
      hash.update(JSON.stringify(row));hash.update("\n");
    }
    return hash.digest("hex");
  }finally{db.close();}
}
for(const n of [100,1000,10000]){
  const dir=await mkdtemp(join(tmpdir(),"patate-rev-perf-")),path=join(dir,"study.db");
  try{
    openNodeSqliteStore(path,scope(old)).close();
    const db=new DatabaseSync(path),schedules=new Map();
    try{
      db.exec("BEGIN IMMEDIATE");
      const stmt=db.prepare("INSERT INTO study_event(sequence,event_id,presentation_id,body) VALUES(?,?,?,?)");
      for(let i=0;i<n;i++){
        const q=questions[i%questions.length],c=old.concepts.get(q.conceptId),t=t0+i*3600000,correct=i%11!==0,sessionId="bench-"+i;
        const previousSchedule=schedules.get(q.questionId)??null,nextSchedule=advanceSchedule(previousSchedule,correct,t);
        schedules.set(q.questionId,nextSchedule);
        const e={sequence:i+1,eventId:"bench-event-"+i,sessionId,sessionOrdinal:1,presentationId:presentationId(sessionId,1,i),...scope(old),schedulerVersion:STUDY_MODEL_VERSION,questionId:q.questionId,questionRevision:q.revision,conceptId:c.conceptId,conceptRevision:c.revision,variantKind:q.variantKind,optionOrder:q.options.map(o=>o.optionId),selectedOptionId:correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId).optionId,correct,presentedAtMs:t,answeredAtMs:t,logicalStudyDay:day(t),previousSchedule,nextSchedule};
        stmt.run(e.sequence,e.eventId,e.presentationId,JSON.stringify(e));
      }
      db.exec("COMMIT");
    }finally{db.close();}
    const digest=bodyDigest(path,n),start=clock();
    const request=validateRevisionSnapshot(bank,inspectNodeRevision(path));
    const validated=clock();
    activateNodeRevision(path,request);
    const activated=clock(),store=openNodeSqliteStore(path,scope(target));
    try{
      const rt=await openRevisionStudyRuntime(bank,store),opened=clock();
      const timings=[];
      for(let i=0;i<5;i++){
        const nowMs=t0+(n+i)*3600000,sessionId="new-bench-"+i,t=clock();
        const plan=await rt.plan({sessionId,nowMs,logicalStudyDay:day(nowMs)});
        assert.equal(plan.kind,"question");
        assert.equal(plan.stats.remaining,null);
        const r=await rt.submit({eventId:"new-bench-"+i,presentation:plan.presentation,selectedOptionId:target.questions.get(plan.presentation.questionId).correctOptionId,answeredAtMs:nowMs,logicalStudyDay:day(nowMs)});
        assert.equal(r.status,"recorded");
        timings.push(clock()-t);
      }
      const saved=await store.read();
      assert.equal(saved.head.count,n+5);
      assert.equal(bodyDigest(path,n),digest);
      assert.deepEqual(await rt.snapshot(),projectStudy(target,saved.events));
      console.log(JSON.stringify({syntheticEvents:n,inspectAndValidateMs:round(validated-start),casMs:round(activated-validated),runtimeOpenMs:round(opened-activated),planAndDurableAnswerMedianMs:round(timings.sort((a,b)=>a-b)[2]),trials:5,exactPrefix:true}));
    }finally{store.close();}
  }finally{await rm(dir,{recursive:true,force:true});}
}
