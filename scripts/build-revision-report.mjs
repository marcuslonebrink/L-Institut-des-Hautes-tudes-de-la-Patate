/** Read-only release report. No scope updates, no learner data, no evidence override. */
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {canonical} from "../core/content/schema-validator.ts";
import {validatePackTransition} from "../core/content/transition.ts";
import {validateContentPack} from "../core/content/validator.ts";
const versions=["0.1.1","0.2.0","0.3.0","0.4.0","0.5.0","0.5.1","0.5.2","0.6.0","0.7.0","0.8.0","0.9.0","0.9.1","0.9.2","0.9.3","0.9.4","0.9.5","0.9.6","0.9.7","0.9.8","0.9.9"];
const snapshotDir=v=>new URL(v==="0.1.1"?"../content/packs/gastronomy-core/":`../content/candidates/gastronomy-core-${v}/`,import.meta.url);
const sha=b=>createHash("sha256").update(b).digest("hex");
const snapshots=[];
for(const v of versions){
 const dir=snapshotDir(v),bytes=await readFile(new URL("pack.json",dir)),pack=JSON.parse(bytes);
 const result=await validateContentPack(pack,{mode:"release",readAsset:path=>readFile(new URL(path,dir))});
 if(!result.ok||result.diagnostics.length||pack.contentVersion!==v)throw Error(`Invalid snapshot ${v}: ${JSON.stringify(result.diagnostics)}`);
 snapshots.push({pack,dir,version:v,sha256:sha(bytes)});
}
const target=snapshots.at(-1),transitions=[];
for(let i=1;i<snapshots.length;i++){
 const a=snapshots[i-1],b=snapshots[i],t=validatePackTransition(a.pack,b.pack);
 if(!t.ok||t.diagnostics.length)throw Error(`Invalid transition ${a.version} -> ${b.version}`);
 transitions.push({from:a.version,to:b.version,diagnostics:0});
}
const by=(p,field,key)=>new Map(p[field].map(x=>[x[key],x]));
const fields=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!["revision","reviewedOn"].includes(k)&&canonical(a[k]??null)!==canonical(b[k]??null)).sort();
const targetq=by(target.pack,"questions","questionId"),targetc=by(target.pack,"concepts","conceptId");
const getAnswer=q=>q.options.find(o=>o.optionId===q.correctOptionId).text;
const snapshotsSummary=snapshots.map(({version,pack,sha256})=>({version,sha256,questions:pack.questions.length,concepts:pack.concepts.length,sources:pack.sources.length,assets:pack.assets.length}));
const legacyScopes=[];
for(const from of snapshots.slice(0,3)){
 const t=validatePackTransition(from.pack,target.pack);
 if(!t.ok||t.diagnostics.length)throw Error(`Invalid direct transition ${from.version}`);
 const initialc=by(from.pack,"concepts","conceptId"),qPath=snapshots.slice(snapshots.indexOf(from));
 const rows=from.pack.questions.map(q=>{
  const c=initialc.get(q.conceptId),next=targetq.get(q.questionId),nc=targetc.get(q.conceptId);
  if(!next||!nc)throw Error("Historical ID missing");
  const questionFields=fields(q,next),conceptFields=fields(c,nc);
  if(q.correctOptionId!==next.correctOptionId||canonical(q.options.map(x=>x.optionId))!==canonical(next.options.map(x=>x.optionId)))throw Error("Unexpected option identity change");
  const history=[];
  let previous=null;
  for(const s of qPath){
   const sq=s.pack.questions.find(x=>x.questionId===q.questionId),sc=s.pack.concepts.find(x=>x.conceptId===q.conceptId);
   if(!sq||!sc)throw Error("Historical question vanished");
   if(!previous||sq.revision!==previous.questionRevision||sc.revision!==previous.conceptRevision){
    previous={version:s.version,questionRevision:sq.revision,conceptRevision:sc.revision};history.push(previous);
   }
  }
  const exact=q.revision===next.revision&&c.revision===nc.revision;
  if(exact&&(questionFields.length||conceptFields.length))throw Error("Revision mismatch");
  const sameAssessment=["prompt","options","correctOptionId","assetId","variantKind","shuffleAllowed","conceptId","safetyCritical","safetyReview"].every(k=>!questionFields.includes(k));
  return {questionId:q.questionId,conceptId:q.conceptId,fromQuestionRevision:q.revision,toQuestionRevision:next.revision,fromConceptRevision:c.revision,toConceptRevision:nc.revision,questionFields,conceptFields,correctOptionIdUnchanged:true,correctTextChanged:getAnswer(q)!==getAnswer(next),assessmentFieldsUnchanged:sameAssessment,revisionPath:history,decision:exact?"preserve-existing-evidence":sameAssessment?"review-candidate-not-authorized":"conservative-repeat",authorizedEquivalence:false};
 });
 const counts=Object.fromEntries(["preserve-existing-evidence","review-candidate-not-authorized","conservative-repeat"].map(s=>[s,rows.filter(r=>r.decision===s).length]));
 legacyScopes.push({from:from.version,to:target.version,sourceSnapshotSha256:from.sha256,targetSnapshotSha256:target.sha256,directTransitionDiagnostics:0,questionCount:rows.length,newQuestions:target.pack.questions.length-rows.length,newConcepts:target.pack.concepts.length-from.pack.concepts.length,counts,rows});
}
const report={stage:"5K.9",target:target.version,notice:"Planeringsunderlag, inte migreringstillstånd. Endast oförändrad fråge- och konceptrevision behåller evidens i dagens motor. Kandidater med oförändrade bedömningsfält är inte godkända som ekvivalenta. Ändrad revision kräver konservativ repetition tills separat 5L-grind har verifierat annat. Historiska events får aldrig ändras eller omrättas.",snapshots:snapshotsSummary,transitions,legacyScopes};
if(!process.argv[2])throw Error("Usage: node scripts/build-revision-report.mjs output.json");
await writeFile(process.argv[2],JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({snapshots:snapshots.length,transitions:transitions.length,legacyScopes:legacyScopes.map(({from,counts,newQuestions,newConcepts})=>({from,counts,newQuestions,newConcepts}))}));
