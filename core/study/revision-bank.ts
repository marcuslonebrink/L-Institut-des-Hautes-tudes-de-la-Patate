/** A release-specific, byte-verified policy. No runtime permission derives
 * from a version number alone. Only this factory can attach a policy to
 * a catalogue; mutable maps supplied by callers never become trusted data. */
import {canonical} from "../content/schema-validator.ts";
import {validatePackTransition} from "../content/transition.ts";
import type {AssetReader,ContentPack,Question} from "../content/types.ts";
import {makeStudyCatalog} from "./catalog.ts";
import {assertAdditiveExpansion} from "./expansion.ts";
import {LEGACY_VERSIONS,REVIEWED_MANIFEST_SHA256,REVISION_SCOPE,TARGET_VERSION} from "./revision-scope.ts";
import {StudyError} from "./types.ts";
import type {Catalog,ReviewEvent} from "./types.ts";

type ImageRef={id:string;revision:number;sha256:string}|null;
type RevisionRef={questionRevision:number;conceptRevision:number;variantKind:Question["variantKind"];correctOptionId:string;asset:ImageRef};
type Decision="exact"|"carry"|"repeat";
type Row={questionId:string;conceptId:string;sourceVersions:string[];from:RevisionRef;to:RevisionRef;decision:Decision};
type SnapshotMeta={version:string;sha256:string;questionCount:number;conceptCount:number};
type Manifest={schemaVersion:number;stage:string;packId:string;status:string;sourceScopes:SnapshotMeta[];target:SnapshotMeta;questions:Row[]};
export type RevisionBankInputs={manifestBytes:Uint8Array;snapshots:ReadonlyMap<string,Uint8Array>;readAsset:AssetReader};
export type VerifiedRevisionBank=Readonly<{packId:string;contentVersion:string}>;
export type RevisionPolicy=Readonly<{isCurrent(event:ReviewEvent):boolean}>;
type BankState={target:ContentPack;catalogs:Map<string,Catalog>;policy:RevisionPolicy};
const verified=new WeakMap<VerifiedRevisionBank,BankState>();
const policies=new WeakMap<Catalog,RevisionPolicy>();
const invalid=()=>new StudyError("invalid-revision-bank","Den granskade innehållsövergången kunde inte verifieras. Studiehistoriken har inte ändrats.");
const badHistory=()=>new StudyError("invalid-history","Sparat svar stämmer inte med sin ursprungliga verifierade kunskapsbank.");
const check=(condition:unknown)=>{if(!condition)throw invalid();};
const equal=(a:unknown,b:unknown)=>canonical(a)===canonical(b);
const hash=async (bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new Uint8Array(bytes))),b=>b.toString(16).padStart(2,"0")).join("");
function parse<T>(bytes:Uint8Array):T{
  try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{throw invalid();}
}
function ref(pack:ContentPack,q:Question):RevisionRef{
  const c=pack.concepts.find(c=>c.conceptId===q.conceptId);
  const a=q.assetId?pack.assets.find(a=>a.assetId===q.assetId):undefined;
  check(c&&(!q.assetId||a));
  return {questionRevision:q.revision,conceptRevision:c!.revision,variantKind:q.variantKind,correctOptionId:q.correctOptionId,asset:a?{id:a.assetId,revision:a.revision,sha256:a.sha256}:null};
}
export function assertExactEvent(catalog:Catalog,event:ReviewEvent){
  const q=catalog.questions.get(event.questionId),c=catalog.concepts.get(event.conceptId);
  if(event.packId!==catalog.packId||event.contentVersion!==catalog.contentVersion||!q||!c||
    q.conceptId!==event.conceptId||q.revision!==event.questionRevision||c.revision!==event.conceptRevision||
    q.variantKind!==event.variantKind||!Array.isArray(event.optionOrder)||event.optionOrder.length!==q.options.length||
    new Set(event.optionOrder).size!==q.options.length||!event.optionOrder.includes(event.selectedOptionId)||
    q.options.some((o,i)=>!event.optionOrder.includes(o.optionId)||(!q.shuffleAllowed&&event.optionOrder[i]!==o.optionId))||
    event.correct!==(q.correctOptionId===event.selectedOptionId))throw badHistory();
}

export async function verifyRevisionBank(input:RevisionBankInputs):Promise<VerifiedRevisionBank>{
  // Copy every byte buffer before the first await. No TOCTOU mutation of
  // caller-owned inputs can alter the mapping after hashing.
  const manifestBytes=new Uint8Array(input.manifestBytes),bytes=new Map([...input.snapshots].map(([v,b])=>[v,new Uint8Array(b)]));
  const readAsset=input.readAsset;
  check(bytes.size===4&&await hash(manifestBytes)===REVIEWED_MANIFEST_SHA256);
  const m=parse<Manifest>(manifestBytes);
  check(m.stage==="5L.1"&&m.schemaVersion===1&&m.status==="editorially-reviewed-not-runtime-enabled"&&m.packId===REVISION_SCOPE.packId&&equal(m.sourceScopes.map(s=>s.version),LEGACY_VERSIONS)&&m.target.version===TARGET_VERSION);
  const packs=new Map<string,ContentPack>(),catalogs=new Map<string,Catalog>();
  for(const s of [...m.sourceScopes,m.target]){
    const b=bytes.get(s.version);check(b&&await hash(b)===s.sha256);
    const pack=parse<ContentPack>(b!);
    check(pack.packId===m.packId&&pack.contentVersion===s.version&&pack.questions.length===s.questionCount&&pack.concepts.length===s.conceptCount);
    packs.set(s.version,pack);
    // Validate actual image bytes for all snapshots. The released historical
    // asset files are byte-identical in the target bundle.
    catalogs.set(s.version,await makeStudyCatalog(pack,{mode:"release",readAsset}));
  }
  const old=packs.get("0.3.0")!,target=packs.get(TARGET_VERSION)!;
  assertAdditiveExpansion(packs.get("0.1.1")!,packs.get("0.2.0")!);
  assertAdditiveExpansion(packs.get("0.2.0")!,old);
  for(const version of LEGACY_VERSIONS)check(validatePackTransition(packs.get(version)!,target).ok);
  const decisions=new Map(m.questions.map(r=>[r.questionId,r]));
  check(decisions.size===m.questions.length&&decisions.size===old.questions.length);
  const tq=new Map(target.questions.map(q=>[q.questionId,q]));
  for(const q of old.questions){
    const row=decisions.get(q.questionId),next=tq.get(q.questionId);
    check(row&&next&&row.conceptId===q.conceptId&&next.conceptId===q.conceptId);
    const from=ref(old,q),to=ref(target,next!);
    check(equal(row!.from,from)&&equal(row!.to,to)&&equal(row!.sourceVersions,LEGACY_VERSIONS.filter(v=>catalogs.get(v)!.questions.has(q.questionId))));
    const exact=from.questionRevision===to.questionRevision&&from.conceptRevision===to.conceptRevision;
    check(["exact","carry","repeat"].includes(row!.decision)&&(row!.decision==="exact")===exact);
    if(row!.decision!=="repeat")check(from.variantKind===to.variantKind&&from.correctOptionId===to.correctOptionId&&
      equal(q.options.map(o=>o.optionId),next!.options.map(o=>o.optionId))&&q.shuffleAllowed===next!.shuffleAllowed&&
      !q.safetyCritical&&!next!.safetyCritical&&(!from.asset||equal(from.asset,to.asset)));
  }
  const policy:RevisionPolicy=Object.freeze({
    isCurrent(event:ReviewEvent){
      const source=catalogs.get(event.contentVersion);
      if(!source)throw badHistory();
      assertExactEvent(source,event);
      if(event.contentVersion===TARGET_VERSION)return true;
      const row=decisions.get(event.questionId);
      if(!row||!row.sourceVersions.includes(event.contentVersion))throw badHistory();
      return row.decision!=="repeat";
    }
  });
  const result=Object.freeze({...REVISION_SCOPE});
  verified.set(result,{target,catalogs,policy});return result;
}
function state(bank:VerifiedRevisionBank){
  const s=verified.get(bank);if(!s)throw invalid();return s;
}
export function revisionTargetPack(bank:VerifiedRevisionBank):ContentPack{return structuredClone(state(bank).target);}
function copyCatalog(c:Catalog):Catalog{
  // Question/concept records and grouped arrays were deep-frozen at catalogue
  // creation. Clone the containers; external changes cannot affect the policy.
  return Object.freeze({...c,questions:new Map(c.questions),concepts:new Map(c.concepts),questionIdsByConcept:new Map(c.questionIdsByConcept),retiredQuestionIds:new Set(c.retiredQuestionIds),retiredConceptIds:new Set(c.retiredConceptIds)});
}
export function revisionCatalog(bank:VerifiedRevisionBank):Catalog{
  const s=state(bank),catalog=copyCatalog(s.catalogs.get(TARGET_VERSION)!);
  policies.set(catalog,s.policy);return catalog;
}
export function revisionSourceCatalog(bank:VerifiedRevisionBank,version:string):Catalog{
  const s=state(bank);if(!LEGACY_VERSIONS.some(v=>v===version))throw invalid();
  return copyCatalog(s.catalogs.get(version)!);
}
/** Only the replay reducer consumes this association. */
export function revisionPolicyFor(catalog:Catalog):RevisionPolicy|undefined{return policies.get(catalog);}
