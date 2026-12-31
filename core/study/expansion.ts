import { canonical } from "../content/schema-validator.ts";
import { validatePackTransition } from "../content/transition.ts";
import type { ContentPack } from "../content/types.ts";
import { projectStudy } from "./ledger.ts";
import { assertHead } from "./store.ts";
import type { LedgerHead, StoredLedger, StudyScope } from "./store.ts";
import { StudyError } from "./types.ts";
import { revisionUpgradeAllowed } from "./revision-scope.ts";
import type { Catalog } from "./types.ts";

// This is an explicit allowlist, not a generic semver-based migration.
// Keep both immutable predecessors for replay and direct upgrades.
export const OLD_SCOPE = Object.freeze({packId:"pack.gastronomy-core",contentVersion:"0.1.1"});
export const NEW_SCOPE = Object.freeze({packId:"pack.gastronomy-core",contentVersion:"0.2.0"});
export const ACTIVE_SCOPE = Object.freeze({packId:"pack.gastronomy-core",contentVersion:"0.3.0"});
export const equalScope=(a:StudyScope,b:StudyScope)=>a.packId===b.packId&&a.contentVersion===b.contentVersion;
export const allowedExpansion=(from:StudyScope,to:StudyScope)=>
  (equalScope(from,OLD_SCOPE)&&equalScope(to,NEW_SCOPE))||
  ((equalScope(from,OLD_SCOPE)||equalScope(from,NEW_SCOPE))&&equalScope(to,ACTIVE_SCOPE));
export const historicalScopeAllowed=(active:StudyScope,event:StudyScope)=>equalScope(active,event)||allowedExpansion(event,active)||revisionUpgradeAllowed(event,active);
export type ExpansionSnapshot = StoredLedger & {fingerprint:string};
export type ExpansionRequest = {expected:LedgerHead;target:StudyScope;fingerprint:string};
const fail=()=>{throw new StudyError("invalid-expansion","Kunskapsbanken eller studiehistoriken kan inte uppgraderas säkert. Historiken har inte nollställts.");};
export function assertAdditiveExpansion(old:ContentPack,next:ContentPack){
  if(!allowedExpansion(old,next)||!validatePackTransition(old,next).ok)fail();
  for(const k of ["topics","concepts","questions","assets","sources"] as const){
    if(canonical(old[k])!==canonical(next[k].slice(0,old[k].length)))fail();
  }
  if(canonical(old.retiredIds)!==canonical(next.retiredIds))fail();
}
export function validateExpansionSnapshot(old:Catalog,next:Catalog,snapshot:ExpansionSnapshot,pilot?:Catalog):ExpansionRequest{
  if(!allowedExpansion(old,next)||!snapshot||!Array.isArray(snapshot.events)||!/^([a-f0-9]{64})$/.test(snapshot.fingerprint))fail();
  assertHead(snapshot.head,old);
  if(snapshot.events.length!==snapshot.head.count||(snapshot.events.at(-1)?.eventId??null)!==snapshot.head.lastEventId||
    snapshot.events.some(e=>!historicalScopeAllowed(old,e)))fail();
  // For mixed history, verify the original-version prefix against its own
  // catalogue, not merely the superset (which might accept future question IDs).
  if(equalScope(old,NEW_SCOPE)&&snapshot.events.some(e=>equalScope(e,OLD_SCOPE))){
    if(!pilot||!equalScope(pilot,OLD_SCOPE))fail();
    const prefix=snapshot.events.filter(e=>equalScope(e,OLD_SCOPE));
    // projectStudy(old,events) below also rejects version regression.
    projectStudy(pilot!,prefix);
  }
  const a=projectStudy(old,snapshot.events),b=projectStudy(next,snapshot.events),empty=projectStudy(next,[]);
  if(a.eventCount!==b.eventCount||a.lastAnsweredAtMs!==b.lastAnsweredAtMs)fail();
  for(const [id,q] of Object.entries(a.questions))if(canonical(q)!==canonical(b.questions[id]))fail();
  for(const [id,c] of Object.entries(a.concepts))if(canonical(c)!==canonical(b.concepts[id]))fail();
  for(const [id,q] of Object.entries(b.questions))if(!old.questions.has(id)&&canonical(q)!==canonical(empty.questions[id]))fail();
  for(const [id,c] of Object.entries(b.concepts))if(!old.concepts.has(id)&&canonical(c)!==canonical(empty.concepts[id]))fail();
  return {expected:snapshot.head,target:{packId:next.packId,contentVersion:next.contentVersion},fingerprint:snapshot.fingerprint};
}
