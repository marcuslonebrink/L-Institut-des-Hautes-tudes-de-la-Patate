import test from "node:test";
import assert from "node:assert/strict";
import {assertManifestStructure,verifyReviewedManifest,readEvidenceInputs,verifyEvidenceFiles,LEGACY_VERSIONS,TARGET_VERSION,sha256,snapshotDir} from "../scripts/verify-evidence-manifest.ts";
import type {EvidenceManifest} from "../scripts/verify-evidence-manifest.ts";
import {readFile} from "node:fs/promises";
import {makeStudyCatalog,planNextQuestion,submitAnswer,projectStudy} from "../core/study/index.ts";
import type {ReviewEvent} from "../core/study/types.ts";

const {manifestBytes,bytes}=await readEvidenceInputs();
const {manifest,packs}=verifyReviewedManifest(manifestBytes,bytes);
const edit=(fn:(m:EvidenceManifest)=>void)=>{const copy=structuredClone(manifest);fn(copy);return copy;};
const row=(id:string)=>manifest.questions.find(r=>r.questionId==="question."+id)!;
const encode=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value));

test("5L.1 reviewed byte pin, actual snapshot assets and explicit coverage for all three deployed releases",async()=>{
  await verifyEvidenceFiles();
  assert.equal(manifest.questions.length,330);
  assert.equal(manifest.concepts.length,76);
  assert.equal(manifest.questions.reduce((n,r)=>n+r.sourceVersions.length,0),610);
  assert.equal(manifest.concepts.reduce((n,r)=>n+r.sourceVersions.length,0),148);
  for(const scope of manifest.sourceScopes)assert.equal(sha256(bytes.get(scope.version)!),scope.sha256);
  assert.deepEqual(manifest.summary,{
    "0.1.1":{exact:0,carry:56,repeat:6,new:960},
    "0.2.0":{exact:0,carry:185,repeat:33,new:804},
    "0.3.0":{exact:1,carry:263,repeat:66,new:692}
  });
  assert.equal(packs.get(TARGET_VERSION)!.questions.length,1022);
});

test("5L.1 explicit semantic dispositions distinguish new demands from illustrated or linguistic equivalence",()=>{
  for(const id of ["mirepoix-03","brunoise-03","jast-03"])assert.equal(row(id).decision,"repeat",id);
  for(const id of ["risotto-03","celeriac-01","gochujang-02","mayonnaise-02","mayonnaise-03","aquafaba-02","quinoa-05","kohlrabi-05","harissa-04"])assert.equal(row(id).decision,"repeat",id);
  for(const id of ["mise-en-place-01","hollandaise-01","hollandaise-03","beurre-blanc-01","kohlrabi-01","fankal-04","julienne-04","fankal-01","chickpeas-03"])assert.equal(row(id).decision,"carry",id);
  assert.equal(row("couscous-02").decision,"exact");
  assert.equal(row("kohlrabi-01").from.asset,null);assert.ok(row("kohlrabi-01").to.asset);
  assert.deepEqual(row("julienne-04").from.asset,row("julienne-04").to.asset);
  assert.equal(row("mayonnaise-02").from.correctOptionId,row("mayonnaise-02").to.correctOptionId);
  assert.notEqual(row("mayonnaise-02").from.variantKind,row("mayonnaise-02").to.variantKind);
  assert.ok(manifest.concepts.every(c=>c.decision==="question-by-question-only"));
});

test("5L.1 modified disposition, editorial reason or version cannot pass pinned manifest verification",()=>{
  const changed=edit(m=>{m.questions.find(r=>r.questionId==="question.jast-03")!.decision="carry";});
  assert.throws(()=>verifyReviewedManifest(encode(changed),bytes),/Unreviewed or modified manifest bytes/);
  const reason=edit(m=>{m.questions[0].reason+=" Ändring.";});
  assert.throws(()=>verifyReviewedManifest(encode(reason),bytes),/Unreviewed or modified manifest bytes/);
  const changedScope=edit(m=>{m.sourceScopes[1].version="0.5.0";});
  assert.throws(()=>verifyReviewedManifest(encode(changedScope),bytes),/Unreviewed or modified manifest bytes/);
});

test("5L.1 independent structural guard rejects missing, duplicate and stale rows, scope or summary",()=>{
  for(const mutate of [
    (m:EvidenceManifest)=>{m.questions.pop();},
    (m:EvidenceManifest)=>{m.questions[1]=structuredClone(m.questions[0]);},
    (m:EvidenceManifest)=>{m.concepts.pop();},
    (m:EvidenceManifest)=>{m.concepts[1]=structuredClone(m.concepts[0]);},
    (m:EvidenceManifest)=>{m.questions[0].from.questionRevision++;},
    (m:EvidenceManifest)=>{m.questions[0].to.conceptRevision++;},
    (m:EvidenceManifest)=>{m.questions[0].sourceVersions.pop();},
    (m:EvidenceManifest)=>{m.questions[0].to.asset!.sha256="0".repeat(64);},
    (m:EvidenceManifest)=>{m.questions[0].to.correctOptionId="option.b";},
    (m:EvidenceManifest)=>{m.questions[0].changedFields=[];},
    (m:EvidenceManifest)=>{m.concepts[0].toRevision++;},
    (m:EvidenceManifest)=>{m.summary["0.3.0"].carry++;},
    (m:EvidenceManifest)=>{m.sourceScopes[1].version="0.5.0";},
    (m:EvidenceManifest)=>{m.target.version="0.9.8";},
    (m:EvidenceManifest)=>{const r=m.questions.find(r=>r.questionId==="question.mirepoix-03")!;r.decision="carry";},
    (m:EvidenceManifest)=>{m.questions.find(r=>r.questionId==="question.couscous-02")!.decision="repeat";}
  ])assert.throws(()=>assertManifestStructure(edit(mutate),bytes));
});

test("5L.1 unknown, missing and altered snapshots fail closed",()=>{
  const missing=new Map(bytes);missing.delete("0.1.1");assert.throws(()=>verifyReviewedManifest(manifestBytes,missing),/Unexpected snapshot set/);
  const extra=new Map(bytes);extra.set("0.4.0",bytes.get("0.3.0")!);assert.throws(()=>verifyReviewedManifest(manifestBytes,extra),/Unexpected snapshot set/);
  for(const v of [...LEGACY_VERSIONS,TARGET_VERSION]){
    const substituted=new Map(bytes);
    const changed=new Uint8Array([...bytes.get(v)!,10]);substituted.set(v,changed);
    assert.throws(()=>verifyReviewedManifest(manifestBytes,substituted),/Snapshot digest mismatch/);
  }
  // Even if someone updates an untrusted digest, differing historical
  // question data cannot be silently covered by the same editorial row.
  const changed=new Map(bytes),pilot=structuredClone(packs.get("0.1.1")!);
  pilot.questions[0].prompt+=" Ändrat.";const modified=encode(pilot);changed.set("0.1.1",modified);
  const forged=edit(m=>{m.sourceScopes[0].sha256=sha256(modified);});
  assert.throws(()=>assertManifestStructure(forged,changed),/Non-identical historical prefix/);
});

test("5L.1 synthetic mixed history: no runtime override, exact original correctness, predicted schedule eligibility only",async()=>{
  let events:readonly ReviewEvent[]=[];
  const starting=Date.UTC(2026,11,26,12);
  for(const [i,version] of LEGACY_VERSIONS.entries()){
    const pack=packs.get(version)!;
    const c=await makeStudyCatalog(pack,{mode:"release",readAsset:p=>readFile(new URL(p,snapshotDir(version)))});
    for(let j=0;j<20;j++){
      const now=starting+i*86400000+j*1000,day=new Date(now).toISOString().slice(0,10);
      const next=planNextQuestion(c,events,{sessionId:"5l1-"+i,nowMs:now,logicalStudyDay:day});
      assert.equal(next.kind,"question");if(next.kind!=="question")throw Error("Unexpected quota");
      const q=c.questions.get(next.presentation.questionId)!;
      const selected=j%3===0?q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId:q.correctOptionId;
      events=submitAnswer(c,events,{presentation:next.presentation,eventId:"5l1-"+i+"-"+j,selectedOptionId:selected,answeredAtMs:now,logicalStudyDay:day}).events;
    }
  }
  const old=await makeStudyCatalog(packs.get("0.3.0")!,{mode:"release",readAsset:p=>readFile(new URL(p,snapshotDir("0.3.0")))});
  const target=await makeStudyCatalog(packs.get(TARGET_VERSION)!,{mode:"release",readAsset:p=>readFile(new URL(p,snapshotDir(TARGET_VERSION)))});
  const original=structuredClone(events);
  const a=projectStudy(old,events),b=projectStudy(target,events);
  const eligible=new Set<string>(),repeat=new Set<string>();
  for(const e of events){
    const r=manifest.questions.find(q=>q.questionId===e.questionId)!;
    assert.ok(r.sourceVersions.includes(e.contentVersion));
    assert.equal(r.from.questionRevision,e.questionRevision);
    assert.equal(r.from.conceptRevision,e.conceptRevision);
    assert.equal(e.correct,e.selectedOptionId===r.from.correctOptionId);
    if(r.decision==="repeat")repeat.add(e.questionId);else eligible.add(e.questionId);
    assert.ok(a.questions[e.questionId].schedule);
    assert.equal(b.questions[e.questionId].status,r.decision==="exact"?"scheduled":"revision-review");
  }
  assert.ok(events.some(e=>!e.correct)&&events.some(e=>e.correct));
  assert.equal(eligible.size+repeat.size,new Set(events.map(e=>e.questionId)).size);
  assert.equal(b.eventCount,60);assert.deepEqual(events,original);
  // No migrated projection/mastery asserted here. 5L.2 must implement and
  // prove actual scheduling, error handling, CAS and post-upgrade replay.
});
