import test from "node:test";
import assert from "node:assert/strict";
import { readFile,writeFile,mkdtemp,mkdir,symlink,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { validateStructure } from "../core/content/schema-validator.ts";
import { validateContentPack } from "../core/content/validator.ts";
import { validatePackTransition } from "../core/content/transition.ts";
import type { Asset,ContentPack,ValidationMode } from "../core/content/types.ts";

const fixture:ContentPack=JSON.parse(await readFile(new URL("../content/fixtures/contract-v1/pack.json",import.meta.url),"utf8"));
const clone=()=>structuredClone(fixture);
const reviewedOn="2026-12-27",publishDate="2026-12-28";
const codes=(r:{diagnostics:{code:string}[]})=>r.diagnostics.map(d=>d.code);
const v=(p:unknown,mode:ValidationMode="fixture")=>validateContentPack(p,{mode});
function releaseTestPack():ContentPack{
  // Ephemeral synthetic object to test gate predicates, not a real approved content pack.
  const p=clone();p.purpose="learning";p.publicationStatus="approved";p.publishDate=publishDate;
  for(const record of [...p.questions,...p.concepts,...p.sources]){record.reviewStatus="approved";record.reviewedOn=reviewedOn;}
  p.sources[0].kind="official";delete p.sources[0].url;
  return p;
}
async function errorCase(mutate:(p:ContentPack)=>void,code:string,mode:ValidationMode="fixture"){
  const p=mode==="release"?releaseTestPack():clone();mutate(p);const r=await v(p,mode);
  assert.equal(r.ok,false,JSON.stringify(r.diagnostics));assert.ok(codes(r).includes(code),JSON.stringify(r.diagnostics));assert.equal(r.pack,undefined);
}
// Tiny known in-memory PNG bytes (not a published image asset).
const png=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ioAAAAASUVORK5CYII=","base64"));
const hash=[...new Uint8Array(await crypto.subtle.digest("SHA-256",png))].map(x=>x.toString(16).padStart(2,"0")).join("");
function asset(p:ContentPack):Asset{
  const a:Asset={assetId:"asset.fixture-a",revision:1,path:"assets/pixel.png",sha256:hash,mediaType:"image/png",neutralAltText:"Testbild.",postAnswerDescription:"En syntetisk bild. Endast test.",origin:"original",rights:{status:"cleared",basis:"owned",licenseOrPermission:"In-memory test data only",attribution:"Test"},verificationStatus:"approved",verifiedOn:reviewedOn};
  p.assets.push(a);p.questions[0].assetId=a.assetId;return a;
}
test("fixture is valid in fixture mode and blocked from release",async()=>{
  assert.equal(validateStructure(fixture).length,0);
  assert.equal((await v(fixture)).ok,true);
  const r=await v(fixture,"release");assert.equal(r.ok,false);assert.ok(codes(r).includes("pack.purpose"));assert.ok(codes(r).includes("source.synthetic"));
});
test("synthetic release-gate test succeeds with complete metadata",async()=>assert.equal((await v(releaseTestPack(),"release")).ok,true));
test("validation never mutates its input",async()=>{const p=clone(),before=JSON.stringify(p);await v(p);assert.equal(JSON.stringify(p),before);});
test("learning draft validates without pretending to be approved",async()=>{
  const p=clone();p.purpose="learning";p.sources[0].kind="other";delete p.sources[0].url;
  assert.equal((await v(p,"draft")).ok,true);assert.equal((await v(p,"release")).ok,false);
});
test("unknown property",()=>errorCase(p=>(p as any).unknown=true,"schema.additionalProperties"));
test("missing required field",()=>errorCase(p=>delete (p.questions[0] as any).rationale,"schema.required"));
test("three options",()=>errorCase(p=>p.questions[0].options.pop(),"schema.minItems"));
test("five options",()=>errorCase(p=>p.questions[0].options.push({optionId:"option.e",text:"Extra"}),"schema.maxItems"));
test("whitespace only",()=>errorCase(p=>p.questions[0].rationale="  \n","schema.pattern"));
test("wrong locale",()=>errorCase(p=>(p as any).locale="en-US","schema.const"));
test("unsupported schema version",()=>errorCase(p=>(p as any).schemaVersion=2,"schema.const"));
test("invalid calendar date",()=>errorCase(p=>p.publishDate="2026-02-30","schema.date"));
test("integer revision and ID syntax",async()=>{
  await errorCase(p=>p.concepts[0].revision=0,"schema.minimum");
  await errorCase(p=>p.questions[0].questionId="bad id","schema.pattern");
});
test("invalid unsafe URI",()=>errorCase(p=>p.sources[0].url="https://user:pass@example.invalid","schema.uri"));
test("duplicate prerequisite references",()=>errorCase(p=>p.concepts[1].prerequisiteIds.push(p.concepts[0].conceptId),"schema.uniqueItems"));
test("duplicate concept ID",()=>errorCase(p=>p.concepts[1].conceptId=p.concepts[0].conceptId,"id.duplicate"));
test("duplicate question ID",()=>errorCase(p=>p.questions[1].questionId=p.questions[0].questionId,"id.duplicate"));
test("duplicated option ID",()=>errorCase(p=>p.questions[0].options[1].optionId=p.questions[0].options[0].optionId,"question.duplicateOptionId"));
test("duplicate normalized options",()=>errorCase(p=>p.questions[0].options[1].text="  TESTALTERNATIV   A  ","question.duplicateOptionText"));
test("valid stable option ID after reordering",async()=>{const p=clone();p.questions[0].options.reverse();assert.equal((await v(p)).ok,true);});
test("correct option must exist",()=>errorCase(p=>p.questions[0].correctOptionId="option.other","question.invalidCorrectOption"));
test("unknown topic, concept, source, image refs",async()=>{
  await errorCase(p=>p.concepts[0].topicIds=["topic.missing"],"ref.missing");
  await errorCase(p=>p.questions[0].conceptId="concept.missing","ref.missing");
  await errorCase(p=>p.questions[0].sourceIds=["source.missing"],"ref.missing");
  await errorCase(p=>p.questions[0].assetId="asset.missing","ref.missing");
});
test("missing parent and missing prerequisite",async()=>{
  await errorCase(p=>p.topics[0].parentTopicId="topic.missing","ref.missing");
  await errorCase(p=>p.concepts[0].prerequisiteIds=["concept.missing"],"ref.missing");
});
test("topic and prerequisite cycles including self cycles",async()=>{
  await errorCase(p=>p.topics[0].parentTopicId=p.topics[1].topicId,"ref.cycle");
  await errorCase(p=>p.concepts[0].prerequisiteIds=[p.concepts[1].conceptId],"ref.cycle");
  await errorCase(p=>p.concepts[0].prerequisiteIds=[p.concepts[0].conceptId],"ref.cycle");
});
test("active retired ID",()=>errorCase(p=>p.retiredIds.questionIds.push(p.questions[0].questionId),"id.retired"));
test("duplicate prompt is a warning, not an error",async()=>{
  const p=clone();p.questions[1].prompt=p.questions[0].prompt.toUpperCase();const r=await v(p);
  assert.equal(r.ok,true);assert.ok(r.diagnostics.some(d=>d.code==="question.duplicatePrompt"&&d.severity==="warning"));
});
test("release refuses draft and missing approval date",async()=>{
  await errorCase(p=>p.questions[0].reviewStatus="draft","review.unapproved","release");
  await errorCase(p=>delete p.concepts[0].reviewedOn,"review.date","release");
  await errorCase(p=>p.sources[0].reviewedOn="2027-01-01","review.afterPublication","release");
  await errorCase(p=>delete p.publishDate,"pack.publishDate","release");
});
test("inherited safety topic rejects unmarked concept",()=>errorCase(p=>p.topics[0].requiresSafetyReview=true,"safety.unmarked"));
test("safety concept rejects unmarked question",()=>errorCase(p=>p.concepts[0].safetyCritical=true,"safety.unmarked"));
test("safety variant rejects unmarked question",()=>errorCase(p=>p.questions[0].variantKind="safety","safety.unmarked"));
test("release safety review is required, with official reviewed source",async()=>{
  await errorCase(p=>p.questions[0].safetyCritical=true,"safety.reviewMissing","release");
  await errorCase(p=>{p.questions[0].safetyCritical=true;p.questions[0].safetyReview={reviewedOn,sourceIds:[p.sources[0].sourceId],notes:"Test"};p.sources[0].kind="other";},"safety.officialSource","release");
  const p=releaseTestPack();p.questions[0].safetyCritical=true;p.questions[0].safetyReview={reviewedOn,sourceIds:[p.sources[0].sourceId],notes:"Synthetic predicate test"};
  assert.equal((await v(p,"release")).ok,true);
});
test("safety source must be in post source list",()=>{
  return errorCase(p=>{
    const alt={...p.sources[0],sourceId:"source.other"};p.sources.push(alt);p.questions[0].safetyCritical=true;p.questions[0].safetyReview={reviewedOn,sourceIds:[alt.sourceId],notes:"Test"};
  },"safety.sourceMismatch","release");
});
test("visual identification requires image",()=>errorCase(p=>p.questions[0].variantKind="visual-identification","question.visualAsset"));
test("visual concept needs nonvisual alternative",async()=>{
  const p=releaseTestPack(),a=asset(p);for(const q of p.questions.filter(q=>q.conceptId===p.concepts[0].conceptId)){q.assetId=a.assetId;q.variantKind="visual-identification";}
  const r=await validateContentPack(p,{mode:"release",readAsset:async()=>png});assert.equal(r.ok,false);assert.ok(codes(r).includes("concept.noNonVisualVariant"));
});
test("release rejects missing question coverage",()=>{
  return errorCase(p=>p.questions=p.questions.filter(q=>q.conceptId===p.concepts[0].conceptId),"concept.noQuestions","release");
});
test("synthetic sources and fixtures cannot be released",()=>errorCase(p=>p.sources[0].kind="synthetic","source.synthetic","release"));
test("asset matching hash and declared signature passes",async()=>{
  const p=releaseTestPack();asset(p);
  const r=await validateContentPack(p,{mode:"release",readAsset:async()=>png});assert.deepEqual(r.diagnostics,[]);assert.equal(r.ok,true);
});
test("validation returns an isolated snapshot even during asset I/O",async()=>{
  const p=releaseTestPack();asset(p);
  const r=await validateContentPack(p,{mode:"release",readAsset:async()=>{p.questions[0].options.pop();return png;}});
  assert.equal(r.ok,true);assert.equal(r.pack?.questions[0].options.length,4);assert.equal(p.questions[0].options.length,3);
});
test("release rejects missing asset reader or asset bytes",async()=>{
  const p=releaseTestPack();asset(p);
  assert.ok(codes(await v(p,"release")).includes("asset.bytesUnavailable"));
  const r=await validateContentPack(p,{mode:"release",readAsset:async()=>null});assert.equal(r.ok,false);assert.ok(codes(r).includes("asset.missingFile"));
});
test("draft missing bytes warns",async()=>{
  const p=clone();asset(p);const r=await v(p);assert.equal(r.ok,true);assert.ok(codes(r).includes("asset.bytesUnavailable"));
});
test("asset path traversal, misleading extension, hash mismatch, wrong signature",async()=>{
  const p=releaseTestPack(),a=asset(p);
  a.path="assets/../pixel.png";assert.ok(codes(await v(p,"release")).includes("schema.pattern"));
  a.path="assets/pixel.jpg";assert.ok(codes(await v(p,"release")).includes("asset.extension"));
  a.path="assets/pixel.png";a.sha256="0".repeat(64);
  const r=await validateContentPack(p,{mode:"release",readAsset:async()=>new Uint8Array([0,1,2])});
  assert.equal(r.ok,false);assert.ok(codes(r).includes("asset.hash"));assert.ok(codes(r).includes("asset.magic"));
});
test("release requires clear rights and approved asset metadata",async()=>{
  await errorCase(p=>{asset(p).rights.status="pending";},"asset.rightsPending","release");
  await errorCase(p=>{asset(p).verificationStatus="draft";},"asset.unapproved","release");
  await errorCase(p=>{asset(p).origin="third-party";},"asset.sourceMissing","release");
});
test("previous snapshot transition accepts added or corrected revisions",()=>{
  const old=clone(),next=clone();next.contentVersion="0.2.0";next.questions[0].prompt+=" (förtydligande)";next.questions[0].revision++;
  assert.equal(validatePackTransition(old,next).ok,true);
});
test("transition rejects same or lower content version, changed record without increased revision",()=>{
  const old=clone(),next=clone();next.questions[0].prompt+=" ändring";
  const r=validatePackTransition(old,next);assert.ok(codes(r).includes("transition.version"));assert.ok(codes(r).includes("transition.revisionUnchanged"));
});
test("transition rejects question being moved to another concept even with higher revision",()=>{
  const old=clone(),next=clone();next.contentVersion="0.2.0";next.questions[0].conceptId=next.concepts[1].conceptId;next.questions[0].revision++;
  assert.ok(codes(validatePackTransition(old,next)).includes("transition.questionMoved"));
});
test("transition preserves deleted IDs as tombstones; no reuse",()=>{
  const old=clone(),next=clone();next.contentVersion="0.2.0";const deleted=next.questions.shift()!;
  assert.ok(codes(validatePackTransition(old,next)).includes("transition.missingTombstone"));
  next.retiredIds.questionIds.push(deleted.questionId);assert.equal(validatePackTransition(old,next).ok,true);
  const newer=structuredClone(next);newer.contentVersion="0.3.0";newer.retiredIds.questionIds=[];newer.questions.push(deleted);
  const r=validatePackTransition(next,newer);assert.ok(codes(r).includes("transition.retiredReuse"));assert.ok(codes(r).includes("transition.lostTombstone"));
});
test("asset byte changes need a new ID",()=>{
  const old=clone();asset(old);const next=structuredClone(old);next.contentVersion="0.2.0";next.assets[0].revision++;next.assets[0].sha256="0".repeat(64);
  assert.ok(codes(validatePackTransition(old,next)).includes("transition.assetBytesChanged"));
});
test("CLI exit statuses and reads actual image bytes; rejects symlink escape",async()=>{
  const root=await mkdtemp(join(tmpdir(),"patate-contract-")),external=await mkdtemp(join(tmpdir(),"patate-outside-"));
  const cli=new URL("../core/content/validate-cli.ts",import.meta.url);
  const run=(...args:string[])=>spawnSync(process.execPath,[fileURLToPath(cli),...args],{encoding:"utf8"});
  try{
    await mkdir(join(root,"assets"));const p=releaseTestPack();asset(p);
    const file=join(root,"pack.json");await writeFile(file,JSON.stringify(p));await writeFile(join(root,"assets","pixel.png"),png);
    assert.equal(run("--mode","release",file).status,0);
    await writeFile(join(root,"assets","pixel.png"),new Uint8Array([1,2,3]));assert.equal(run("--mode","release",file).status,1);
    await rm(join(root,"assets","pixel.png"));await writeFile(join(external,"pixel.png"),png);await symlink(join(external,"pixel.png"),join(root,"assets","pixel.png"));
    const escaped=run("--mode","release",file);assert.equal(escaped.status,1);assert.ok(escaped.stdout.includes("asset.unreadable"));
    await writeFile(file,"{");assert.equal(run("--mode","release",file).status,2);assert.equal(run("--mode","bad",file).status,2);
  }finally{await rm(root,{recursive:true,force:true});await rm(external,{recursive:true,force:true});}
});
