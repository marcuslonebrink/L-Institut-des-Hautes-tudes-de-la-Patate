import {canonical} from "../content/schema-validator.ts";
import {historicalScopeAllowed} from "./expansion.ts";
import type {ExpansionRequest,ExpansionSnapshot} from "./expansion.ts";
import {projectStudy} from "./ledger.ts";
import {revisionCatalog,revisionSourceCatalog} from "./revision-bank.ts";
import type {VerifiedRevisionBank} from "./revision-bank.ts";
import {isRevisionSource,REVIEWED_MANIFEST_SHA256,REVISION_SCOPE} from "./revision-scope.ts";
import {assertHead} from "./store.ts";
import {StudyError} from "./types.ts";
export type RevisionRequest=ExpansionRequest&{manifestSha256:string};
const fail=()=>new StudyError("invalid-revision-upgrade","Studiehistoriken kan inte uppgraderas säkert. Ingen historik har nollställts.");

/** Pure gate before the storage CAS. No new events or persisted projections. */
export function validateRevisionSnapshot(bank:VerifiedRevisionBank,snapshot:ExpansionSnapshot):RevisionRequest{
  if(!snapshot||!snapshot.head||!isRevisionSource(snapshot.head)||!Array.isArray(snapshot.events)||!(/^[a-f0-9]{64}$/).test(snapshot.fingerprint))throw fail();
  const old=revisionSourceCatalog(bank,snapshot.head.contentVersion),target=revisionCatalog(bank);
  assertHead(snapshot.head,old);
  if(snapshot.events.length!==snapshot.head.count||(snapshot.events.at(-1)?.eventId??null)!==snapshot.head.lastEventId||
    snapshot.events.some(e=>!e||!historicalScopeAllowed(old,e)))throw fail();
  // Replay target policy verifies every event against its own source bank,
  // including exact previous/nextSchedule before deriving current state.
  const after=projectStudy(target,snapshot.events),before=projectStudy(old,snapshot.events);
  if(after.eventCount!==before.eventCount||after.lastAnsweredAtMs!==before.lastAnsweredAtMs)throw fail();
  for(const [id,q] of Object.entries(before.questions)){
    const a=after.questions[id];
    if(!a||q.totalAttempts!==a.totalAttempts)throw fail();
    if(a.status==="scheduled"&&(q.status!=="scheduled"||canonical(q.schedule)!==canonical(a.schedule)))throw fail();
    if(q.totalAttempts===0&&(a.status!=="unseen"||a.schedule!==null))throw fail();
    if(a.status==="revision-review"&&(q.totalAttempts===0||a.schedule!==null))throw fail();
  }
  for(const [id,c] of Object.entries(before.concepts)){
    const a=after.concepts[id];
    if(!a||a.totalAttempts!==c.totalAttempts||a.firstEventId!==c.firstEventId||canonical(a.lastEvent)!==canonical(c.lastEvent))throw fail();
  }
  for(const [id,q] of Object.entries(after.questions))if(!old.questions.has(id)&&(q.totalAttempts!==0||q.status!=="unseen"||q.schedule!==null))throw fail();
  for(const [id,c] of Object.entries(after.concepts))if(!old.concepts.has(id)&&(c.totalAttempts!==0||c.introduced||c.classification!=="new"))throw fail();
  return {expected:structuredClone(snapshot.head),target:{...REVISION_SCOPE},fingerprint:snapshot.fingerprint,manifestSha256:REVIEWED_MANIFEST_SHA256};
}
