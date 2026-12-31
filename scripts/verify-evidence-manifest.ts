/**
 * 5L.1: offline verification of the editorial mapping, NOT a runtime migration.
 * The reviewed bytes are pinned. Editing a reason or a disposition, or replacing
 * any source/target snapshot, requires explicit review and a new pin.
 */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {canonical} from "../core/content/schema-validator.ts";
import {validateContentPack} from "../core/content/validator.ts";
import {validatePackTransition} from "../core/content/transition.ts";
import type {ContentPack,Concept,Question} from "../core/content/types.ts";

export const LEGACY_VERSIONS=["0.1.1","0.2.0","0.3.0"] as const;
export const TARGET_VERSION="0.9.9";
export const REVIEWED_MANIFEST_SHA256="0d39f2d730cd869daf3bbdae1d9baa3ed9b95dd1c2f6facee3983fb2c31d526f";
export const MANIFEST_URL=new URL("../docs/EVIDENCE-DECISIONS-5L1.json",import.meta.url);
export const snapshotDir=(version:string)=>new URL(version==="0.1.1"?"../content/packs/gastronomy-core/":`../content/candidates/gastronomy-core-${version}/`,import.meta.url);
export const sha256=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
type SnapshotMetadata={version:string;sha256:string;questionCount:number;conceptCount:number};
type ImageRef={id:string;revision:number;sha256:string}|null;
type RevisionRef={questionRevision:number;conceptRevision:number;variantKind:Question["variantKind"];correctOptionId:string;asset:ImageRef};
type ConceptDecision={conceptId:string;fromRevision:number;toRevision:number;sourceVersions:string[];changedFields:string[];decision:"question-by-question-only";reason:string};
type Disposition="exact"|"carry"|"repeat";
type QuestionDecision={questionId:string;conceptId:string;sourceVersions:string[];from:RevisionRef;to:RevisionRef;changedFields:string[];decision:Disposition;reason:string};
type Summary={exact:number;carry:number;repeat:number;new:number};
export type EvidenceManifest={schemaVersion:1;stage:"5L.1";packId:string;date:string;status:"editorially-reviewed-not-runtime-enabled";sourceScopes:SnapshotMetadata[];target:SnapshotMetadata;summary:Record<string,Summary>;concepts:ConceptDecision[];questions:QuestionDecision[]};
export type SnapshotBytes=ReadonlyMap<string,Uint8Array>;
const equivalent=(a:unknown,b:unknown,msg:string)=>assert.equal(canonical(a),canonical(b),msg);
const fields=(a:object,b:object)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>canonical((a as Record<string,unknown>)[k]??null)!==canonical((b as Record<string,unknown>)[k]??null)).sort();
const reason=(r:unknown):r is string=>typeof r==="string"&&r.trim()===r&&r.length>=20;
function byId<T,K extends keyof T>(rows:T[],key:K){
  const map=new Map(rows.map(row=>[row[key],row]));
  assert.equal(map.size,rows.length,"Duplicate ID");
  return map;
}
function makeRef(pack:ContentPack,q:Question,c:Concept):RevisionRef{
  const a=q.assetId?pack.assets.find(a=>a.assetId===q.assetId):undefined;
  if(q.assetId)assert.ok(a,"Question references missing asset");
  return {questionRevision:q.revision,conceptRevision:c.revision,variantKind:q.variantKind,correctOptionId:q.correctOptionId,asset:a?{id:a.assetId,revision:a.revision,sha256:a.sha256}:null};
}

/** Structural checks are independent of the reviewed-byte pin. They cannot,
 * alone, establish semantic equivalence. Only verified manifest bytes may be
 * used by a future migration implementation. */
export function assertManifestStructure(m:EvidenceManifest,bytes:SnapshotBytes){
  const versions=[...LEGACY_VERSIONS,TARGET_VERSION];
  assert.equal(bytes.size,versions.length,"Unexpected snapshot set");
  assert.equal(m.schemaVersion,1);assert.equal(m.stage,"5L.1");
  assert.equal(m.status,"editorially-reviewed-not-runtime-enabled");assert.equal(m.date,"2026-12-31");
  assert.equal(m.packId,"pack.gastronomy-core");
  equivalent(m.sourceScopes.map(s=>s.version),LEGACY_VERSIONS,"Historical versions must be explicit");
  assert.equal(m.target.version,TARGET_VERSION);
  const packs=new Map<string,ContentPack>();
  for(const s of [...m.sourceScopes,m.target]){
    const b=bytes.get(s.version);assert.ok(b,"Missing source snapshot");
    assert.equal(sha256(b),s.sha256,"Snapshot digest mismatch");
    const pack=JSON.parse(new TextDecoder().decode(b)) as ContentPack;
    assert.equal(pack.packId,m.packId);assert.equal(pack.contentVersion,s.version);
    assert.equal(pack.questions.length,s.questionCount);assert.equal(pack.concepts.length,s.conceptCount);
    assert.equal(pack.publicationStatus,"approved");
    byId(pack.questions,"questionId");byId(pack.concepts,"conceptId");
    packs.set(s.version,pack);
  }
  const old=packs.get("0.3.0")!,target=packs.get(TARGET_VERSION)!;
  // A single row covers earlier releases only because every historical entity
  // is byte-semantically identical in those additive prefixes.
  for(const v of LEGACY_VERSIONS){
    const pack=packs.get(v)!;
    for(const k of ["questions","concepts","topics","assets","sources"] as const)
      equivalent(pack[k],old[k].slice(0,pack[k].length),`Non-identical historical prefix: ${v} ${k}`);
    equivalent(pack.retiredIds,old.retiredIds,"Different retired IDs");
    const result=validatePackTransition(pack,target);
    assert.ok(result.ok&&result.diagnostics.length===0,"Invalid source-to-target content transition");
  }
  const oldc=byId(old.concepts,"conceptId"),newc=byId(target.concepts,"conceptId"),newq=byId(target.questions,"questionId");
  const cm=byId(m.concepts,"conceptId"),qm=byId(m.questions,"questionId");
  assert.equal(cm.size,old.concepts.length,"Incomplete concept coverage");
  assert.equal(qm.size,old.questions.length,"Incomplete question coverage");
  const scopes=(kind:"questions"|"concepts",id:string)=>LEGACY_VERSIONS.filter(v=>packs.get(v)![kind].some(e=>(kind==="questions"?(e as Question).questionId:(e as Concept).conceptId)===id));
  for(const c of old.concepts){
    const d=cm.get(c.conceptId),t=newc.get(c.conceptId);assert.ok(d&&t,"Missing concept mapping");
    assert.ok(reason(d.reason),"Missing concept reason");
    assert.equal(c.learningObjective,t.learningObjective,"Changed learning objective requires separate review");
    equivalent(d,{conceptId:c.conceptId,fromRevision:c.revision,toRevision:t.revision,sourceVersions:scopes("concepts",c.conceptId),changedFields:fields(c,t),decision:"question-by-question-only",reason:d.reason},"Stale/malformed concept mapping");
  }
  for(const q of old.questions){
    const r=qm.get(q.questionId),t=newq.get(q.questionId),c=oldc.get(q.conceptId),d=newc.get(q.conceptId);
    assert.ok(r&&t&&c&&d,"Missing question mapping");
    assert.ok(reason(r.reason),"Missing question reason");
    assert.ok(["carry","repeat","exact"].includes(r.decision),"Unknown disposition");
    assert.equal(q.conceptId,t.conceptId,"Moved question needs a separate mapping");
    const from=makeRef(old,q,c),to=makeRef(target,t,d);
    equivalent(r,{questionId:q.questionId,conceptId:q.conceptId,sourceVersions:scopes("questions",q.questionId),from,to,changedFields:fields(q,t),decision:r.decision,reason:r.reason},"Stale/malformed question mapping");
    const exact=q.revision===t.revision&&c.revision===d.revision;
    assert.equal(r.decision==="exact",exact,"Exact revision disposition mismatch");
    if(exact){equivalent(q,t,"Changed question with exact revision");equivalent(c,d,"Changed concept with exact revision");}
    if(r.decision!=="repeat"){
      assert.equal(q.variantKind,t.variantKind,"Changed variant must be repeated");
      assert.equal(q.correctOptionId,t.correctOptionId,"Changed correct option must be repeated");
      equivalent(q.options.map(o=>o.optionId),t.options.map(o=>o.optionId),"Changed option IDs");
      assert.equal(q.shuffleAllowed,t.shuffleAllowed);
      // The audited legacy pack contains no safety-critical items. Do not
      // automatically extend this policy to safety-critical items.
      assert.equal(q.safetyCritical||t.safetyCritical||c.safetyCritical||d.safetyCritical,false);
      equivalent(q.safetyReview??null,t.safetyReview??null,"Changed safety review");
      if(from.asset)equivalent(from.asset,to.asset,"Changed historical picture must be repeated");
    }
  }
  const summary=Object.fromEntries(LEGACY_VERSIONS.map(v=>{
    const rows=m.questions.filter(r=>r.sourceVersions.includes(v));
    return [v,{exact:rows.filter(r=>r.decision==="exact").length,carry:rows.filter(r=>r.decision==="carry").length,repeat:rows.filter(r=>r.decision==="repeat").length,new:target.questions.length-rows.length}];
  }));
  equivalent(m.summary,summary,"Incorrect totals");
  return {manifest:m,packs};
}

export function verifyReviewedManifest(manifestBytes:Uint8Array,bytes:SnapshotBytes){
  assert.equal(sha256(manifestBytes),REVIEWED_MANIFEST_SHA256,"Unreviewed or modified manifest bytes");
  return assertManifestStructure(JSON.parse(new TextDecoder().decode(manifestBytes)) as EvidenceManifest,bytes);
}

export async function readEvidenceInputs(){
  const manifestBytes=await readFile(MANIFEST_URL);
  const bytes=new Map<string,Uint8Array>();
  for(const v of [...LEGACY_VERSIONS,TARGET_VERSION])bytes.set(v,await readFile(new URL("pack.json",snapshotDir(v))));
  return {manifestBytes,bytes};
}

/** Verifies the pinned mapping and the actual content assets on disk. */
export async function verifyEvidenceFiles(){
  const {manifestBytes,bytes}=await readEvidenceInputs(),verified=verifyReviewedManifest(manifestBytes,bytes);
  for(const [v,pack] of verified.packs){
    const result=await validateContentPack(pack,{mode:"release",readAsset:p=>readFile(new URL(p,snapshotDir(v)))});
    assert.ok(result.ok&&result.diagnostics.length===0,`Invalid snapshot/assets ${v}: ${JSON.stringify(result.diagnostics)}`);
  }
  return verified;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {manifest}=await verifyEvidenceFiles();
  console.log(JSON.stringify({manifestSha256:REVIEWED_MANIFEST_SHA256,concepts:manifest.concepts.length,questions:manifest.questions.length,summary:manifest.summary},null,2));
}
